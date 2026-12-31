using OpenCvSharp;
using System.Text.Json;
var builder=WebApplication.CreateBuilder(args);
builder.WebHost.UseUrls("http://127.0.0.1:5186");
var app=builder.Build();
app.Use(async (ctx,next)=>{
    if(ctx.Request.Host.Host!="127.0.0.1" || (ctx.Request.Method=="POST" && ctx.Request.ContentType!="image/png")){ctx.Response.StatusCode=400;return;}
    await next();
});
app.UseDefaultFiles(); app.UseStaticFiles();
app.MapGet("/intro",()=>Results.File(Path.GetFullPath("vision.html"),"text/html; charset=utf-8"));
app.MapGet("/ready",()=>"VisionLab " + Cv2.GetVersionString());
var source=File.ReadAllText("Program.cs").Replace("\r","");
app.MapPost("/run", async (HttpRequest req)=>{
 try{
    if(req.ContentLength is not (> 0 and < 8000000))return Results.BadRequest();
    var steps=JsonSerializer.Deserialize<Step[]>(req.Query["s"].ToString())!;
    if(steps.Length is <1 or >10)return Results.BadRequest();
    using var stream=new MemoryStream(); await req.Body.CopyToAsync(stream);
    using var original=Cv2.ImDecode(stream.ToArray(),ImreadModes.Color);
    if(original.Empty()||original.Width>1280||original.Height>1280)return Results.BadRequest();
    var results=new List<object>(); var pipeline=new List<string>();
    using var current=original.Clone();
    foreach(var op in steps){
      int p=op.p,q=op.q;
      if(p<0||p>2000000||q<0||q>3000)return Results.BadRequest();
      if(" blur median open close erode dilate blackhat adaptive ".Contains(" "+op.id+" ")&&(p<3||p>81||p%2==0))return Results.BadRequest();
      using var src=current.Clone(); using var dst=new Mat(); string note="";
      switch(op.id){
        case "gray": {
            using var gray = Gray(src);
            gray.CopyTo(dst);
            break;
        }
        case "light": {
            src.ConvertTo(dst, -1, p / 100.0, q - 100);
            break;
        }
        case "roi": {
            int w = Math.Max(1, src.Width * p / 100), h = Math.Max(1, src.Height * q / 100);
            using var crop = new Mat(src, new Rect((src.Width-w)/2, (src.Height-h)/2, w, h));
            crop.CopyTo(dst);
            break;
        }
        case "hsv": {
            if (src.Channels() != 3) throw new Exception("选色需要彩色输入，请将选色放在灰度化之前。");
            using var hsv = new Mat();
            Cv2.CvtColor(src, hsv, ColorConversionCodes.BGR2HSV);
            Cv2.InRange(hsv, new Scalar(p,70,45), new Scalar(q,255,255), dst);
            break;
        }
        case "blur": {
            Cv2.GaussianBlur(src, dst, new Size(p,p), 0);
            break;
        }
        case "median": {
            Cv2.MedianBlur(src, dst, p);
            break;
        }
        case "equal": {
            using var gray = Gray(src);
            Cv2.EqualizeHist(gray, dst);
            break;
        }
        case "binary": {
            using var gray = Gray(src);
            Cv2.Threshold(gray, dst, p, 255, q == 1 ? ThresholdTypes.BinaryInv : ThresholdTypes.Binary);
            break;
        }
        case "otsu": {
            using var gray = Gray(src);
            double t = Cv2.Threshold(gray, dst, 0, 255, ThresholdTypes.BinaryInv | ThresholdTypes.Otsu);
            note = $"自动阈值 {t:F0}";
            break;
        }
        case "adaptive": {
            using var gray = Gray(src);
            Cv2.AdaptiveThreshold(gray, dst, 255, AdaptiveThresholdTypes.GaussianC, ThresholdTypes.BinaryInv, p, q);
            break;
        }
        case "sobel": {
            using var gray = Gray(src);
            using var grad = new Mat();
            Cv2.Sobel(gray, grad, MatType.CV_16S, p, 1-p);
            Cv2.ConvertScaleAbs(grad, dst);
            break;
        }
        case "canny": {
            using var gray = Gray(src);
            Cv2.Canny(gray, dst, p, q);
            break;
        }
        case "count": {
            using var gray = Gray(src);
            using var mask = new Mat();
            Cv2.Threshold(gray, mask, 127, 255, ThresholdTypes.Binary);
            Cv2.FindContours(mask, out Point[][] contours, out _, RetrievalModes.External, ContourApproximationModes.ApproxSimple);
            Cv2.CvtColor(gray, dst, ColorConversionCodes.GRAY2BGR);
            int total = 0;
            foreach (var contour in contours.OrderBy(c => Cv2.BoundingRect(c).Y)) {
                if (Cv2.ContourArea(contour) < p) continue;
                var r = Cv2.BoundingRect(contour);
                Cv2.Rectangle(dst, r, new Scalar(130,220,10), 2);
                Cv2.PutText(dst, (++total).ToString(), new Point(r.X, Math.Max(22,r.Y-3)),
                    HersheyFonts.HersheySimplex, 0.7, new Scalar(0,130,255), 2);
            }
            note = $"保留 {total} 个 / 共 {contours.Length} 条外轮廓";
            break;
        }
        case "erode": {
            using var kernel = Cv2.GetStructuringElement(MorphShapes.Ellipse, new Size(p,p));
            Cv2.MorphologyEx(src, dst, MorphTypes.Erode, kernel);
            break;
        }
        case "dilate": {
            using var kernel = Cv2.GetStructuringElement(MorphShapes.Ellipse, new Size(p,p));
            Cv2.MorphologyEx(src, dst, MorphTypes.Dilate, kernel);
            break;
        }
        case "open": {
            using var kernel = Cv2.GetStructuringElement(MorphShapes.Ellipse, new Size(p,p));
            Cv2.MorphologyEx(src, dst, MorphTypes.Open, kernel);
            break;
        }
        case "close": {
            using var kernel = Cv2.GetStructuringElement(MorphShapes.Ellipse, new Size(p,p));
            Cv2.MorphologyEx(src, dst, MorphTypes.Close, kernel);
            break;
        }
        case "blackhat": {
            using var kernel = Cv2.GetStructuringElement(MorphShapes.Ellipse, new Size(p,p));
            Cv2.MorphologyEx(src, dst, MorphTypes.BlackHat, kernel);
            break;
        }
        default: return Results.BadRequest();
      }
      dst.CopyTo(current);
      var body=source.Split("case \""+op.id+"\": {\n")[1].Split("            break;")[0];
      pipeline.Add("// "+op.id+"\n{\n    using var src = current.Clone();\n    using var dst = new Mat();\n    int p = "+p+", q = "+q+";\n"+body.Replace("            ","    ")+"    dst.CopyTo(current);\n}");
      if(note==""&&dst.Channels()==1)note=$"平均灰度 {Cv2.Mean(dst).Val0:F1}";
      results.Add(new {img=Convert.ToBase64String(dst.ToBytes(".png")), note, channels=dst.Channels(), w=dst.Width,h=dst.Height});
    }
    string code="using OpenCvSharp;\nusing System;\nusing System.Linq;\n\nusing var current = Cv2.ImRead(\"input.png\", ImreadModes.Color);\nif (current.Empty()) throw new Exception(\"请检查 input.png 路径\");\nstring note = \"\";\n"+string.Join("\n",pipeline)+"\nCv2.ImWrite(\"result.png\", current);\nConsole.WriteLine(note);\n\nstatic Mat Gray(Mat src)\n"+source.Split("static Mat Gray(Mat src)\n").Last().Split("record Step")[0];
    return Results.Json(new {results,code});
 }catch(Exception ex){return Results.BadRequest(ex.Message.Contains("选色")?ex.Message:"无法处理这组输入，请检查图片或调整算子参数。");}
});
app.Run();
static Mat Gray(Mat src)
{
    var gray = new Mat();
    if (src.Channels() == 1) src.CopyTo(gray);
    else Cv2.CvtColor(src, gray, ColorConversionCodes.BGR2GRAY);
    return gray;
}
record Step(string id,int p,int q);
