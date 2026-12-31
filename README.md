# 看见像素 · OpenCV 算子实验室

这是一个在浏览器里操作的计算机视觉学习项目。主实验室提供 18 节算子课和 6 个组合案例，可以调参、查看每一步的图像，并导出对应的 C# 代码。另有 6 节交互式入门课，介绍像素、颜色、滤镜、边缘、分类和检测。

## 启动实验室

准备 **64 位 Windows（x64）**、**.NET 9 SDK** 和支持 Canvas 的现代浏览器（如 Edge 或 Chrome）。项目通过 NuGet 安装 OpenCvSharp 及其 Windows 原生运行库，首次还原依赖时需要能访问 NuGet 包源。

在包含 `VisionLab.csproj` 和 `Program.cs` 的项目根目录打开 PowerShell，执行以下命令。

```powershell
dotnet --list-sdks
dotnet restore ./VisionLab.csproj
dotnet run --project ./VisionLab.csproj --no-restore
```

确认 SDK 列表有 `9.0.x`。看到 `Now listening on: http://127.0.0.1:5186` 后，在浏览器打开 [http://127.0.0.1:5186](http://127.0.0.1:5186)。请保留终端窗口，使用完毕后按 **Ctrl+C** 停止服务。

主实验室依赖本机服务。地址请使用 `127.0.0.1`，后端只接受这个主机名。只想学习入门六课时，可以直接用浏览器打开根目录的 [vision.html](vision.html)，也可以在实验室中点「复习六课」。

## 做一次实验

1. 在左侧「学习路线」找到「垫圈计数」。页面会加载「金属垫圈」样图和默认流程：灰度化 → 固定阈值 → 开运算 → 外轮廓计数。
2. 逐个点击「处理流程」中的步骤。左图显示该步的输入，右图显示该步的输出。把鼠标移到图上可以查看像素坐标和值。点击「对照原图」可将左图切换为原图。
3. 选中「外轮廓计数」，默认样图应显示 12 个保留轮廓。试着把「最小面积」调到 0，再删除「开运算」，观察小碎屑是否也被标框。点击「恢复本课示例」即可恢复样图、顺序和参数。
4. 用「本地图片」导入自己的 PNG 或 JPG，或用样图下拉框换图。图片在本机处理，导入时会按比例将最长边缩至 960 像素以内。可添加、前移、后移或删除算子，一条流程最多 10 步。「保存结果」下载右图当前步骤的 `result.png`。
5. 完成页面下方的「课后自测」。答对的课程会打勾，进度保存在当前浏览器中。

## 导出并运行 C# 代码

处理成功后展开「查看 C# 代码 · 当前整条流程」，点击「保存输入图」和「下载 Program.cs」，得到 `input.png` 和 `Program.cs`。导出的代码会运行整条流程，写出最后一步的结果。

打开另一个 PowerShell 窗口，在实验室项目目录之外创建独立的控制台项目。

```powershell
dotnet new console -n MyVision -f net9.0
Set-Location MyVision
dotnet add package OpenCvSharp4 --version 4.14.0.20261127
dotnet add package OpenCvSharp4.runtime.win --version 4.14.0.20261127
```

把下载的 `Program.cs` 和 `input.png` 放进 `MyVision`，用下载的代码替换控制台项目自动生成的 `Program.cs`。保留实验室自己的 `Program.cs`。在 `MyVision` 目录执行 `dotnet run`，输出图片 `result.png` 会出现在同一目录。

## 常见问题

| 现象 | 处理方法 |
| --- | --- |
| 找不到项目或启动时提示找不到 `Program.cs` | 切换到项目根目录再执行启动命令。服务运行时会读取根目录的 `Program.cs` 来生成示例代码。 |
| 页面打不开或返回 400 | 检查服务是否启动，并使用 `http://127.0.0.1:5186`。若终端提示端口被占用，先访问下方的就绪地址。若已有实验室实例在运行，可以直接使用。否则请释放 5186 端口后重试。 |
| 无法判断 OpenCV 是否就绪 | 在浏览器打开 [http://127.0.0.1:5186/ready](http://127.0.0.1:5186/ready)。正常时会显示 `VisionLab` 和 OpenCV 版本。 |
| 按颜色选取时报错 | 将「按颜色选取」移到灰度化或二值化之前，确保它接收彩色输入。同时检查色相下限是否小于或等于上限。 |
| 本地图像无法读取 | 换一张能在浏览器中正常打开的 PNG 或 JPG，再用内置样图确认服务可用。 |
| 导出的代码提示 CS0219 | 部分步骤没有用到生成的参数变量，可能出现未使用变量的警告。只要运行成功并生成 `result.png`，就可以忽略这类警告。 |

## 项目文件

| 文件或目录 | 用途 |
| --- | --- |
| [VisionLab.csproj](VisionLab.csproj) | .NET 目标框架和 OpenCvSharp 依赖 |
| [Program.cs](Program.cs) | 本机 Web 服务、图像处理和 C# 代码导出 |
| [wwwroot/](wwwroot/) | 实验室页面、交互逻辑、课程和样图 |
| [vision.html](vision.html) | 可单独打开的六节入门课 |
