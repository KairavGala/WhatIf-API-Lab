# Generate WhatIf Raster Favicon & PWA Assets
$projectRoot = "C:\Projects\WhatIf-API-Lab"
$publicDir = Join-Path $projectRoot "public"
$svgPath = Join-Path $publicDir "favicon.svg"
$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"

Write-Host "Rendering 512x512 master PNG from SVG with Chrome headless..."
$master512 = Join-Path $publicDir "icon-512.png"
Start-Process -FilePath $chromePath -ArgumentList @(
    "--headless=new",
    "--screenshot=$master512",
    "--window-size=512,512",
    "--default-background-color=00000000",
    "$svgPath"
) -Wait

if (!(Test-Path $master512)) {
    Write-Error "Failed to render master 512 PNG!"
    exit 1
}

Write-Host "Generating downscaled assets with high-quality bicubic interpolation..."
Add-Type -AssemblyName System.Drawing

$src = [System.Drawing.Image]::FromFile($master512)

# Resolutions to generate
$sizes = @(
    @{ Name = "icon-192.png"; Size = 192 },
    @{ Name = "apple-touch-icon.png"; Size = 180 },
    @{ Name = "favicon-32x32.png"; Size = 32 },
    @{ Name = "favicon-16x16.png"; Size = 16 }
)

foreach ($item in $sizes) {
    $outPath = Join-Path $publicDir $item.Name
    $bmp = New-Object System.Drawing.Bitmap $item.Size, $item.Size
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.DrawImage($src, 0, 0, $item.Size, $item.Size)
    $bmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $g.Dispose()
    $bmp.Dispose()
    Write-Host "✓ Generated $outPath"
}

$src.Dispose()

# Now generate multi-resolution favicon.ico containing 16x16 and 32x32 frames
Write-Host "Packaging multi-resolution favicon.ico..."
$png16Bytes = [System.IO.File]::ReadAllBytes((Join-Path $publicDir "favicon-16x16.png"))
$png32Bytes = [System.IO.File]::ReadAllBytes((Join-Path $publicDir "favicon-32x32.png"))

$icoPath = Join-Path $publicDir "favicon.ico"
$fs = [System.IO.File]::Create($icoPath)
$bw = New-Object System.IO.BinaryWriter($fs)

# ICONDIR header (6 bytes)
$bw.Write([uint16]0) # Reserved
$bw.Write([uint16]1) # Type: 1 = Icon
$bw.Write([uint16]2) # Count: 2 images

$offset = 6 + (2 * 16) # Start of image data

# Entry 1: 16x16
$bw.Write([byte]16) # Width
$bw.Write([byte]16) # Height
$bw.Write([byte]0)  # Colors
$bw.Write([byte]0)  # Reserved
$bw.Write([uint16]1) # Planes
$bw.Write([uint16]32) # Bit count
$bw.Write([uint32]$png16Bytes.Length) # Size in bytes
$bw.Write([uint32]$offset) # Offset

$offset += $png16Bytes.Length

# Entry 2: 32x32
$bw.Write([byte]32) # Width
$bw.Write([byte]32) # Height
$bw.Write([byte]0)  # Colors
$bw.Write([byte]0)  # Reserved
$bw.Write([uint16]1) # Planes
$bw.Write([uint16]32) # Bit count
$bw.Write([uint32]$png32Bytes.Length) # Size in bytes
$bw.Write([uint32]$offset) # Offset

# Write image data
$bw.Write($png16Bytes)
$bw.Write($png32Bytes)

$bw.Close()
$fs.Close()

Write-Host "✓ Generated $icoPath"

# Summary
Get-ChildItem $publicDir | Select-Object Name, Length
