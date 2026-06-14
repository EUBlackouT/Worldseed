Add-Type -AssemblyName System.Drawing

function CropTo($src, $dst, $x, $y, $w, $h, $outW, $outH) {
  $img = [System.Drawing.Image]::FromFile($src)
  $bmp = New-Object System.Drawing.Bitmap($outW, $outH)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  $destRect = New-Object System.Drawing.Rectangle(0, 0, $outW, $outH)
  $srcRect = New-Object System.Drawing.Rectangle($x, $y, $w, $h)
  $g.DrawImage($img, $destRect, $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
  $g.Dispose()
  $img.Dispose()
  $bmp.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
  Write-Host "wrote $dst"
}

# tight band around the flourish so CSS "contain" scaling shows the whole motif
CropTo 'C:\Users\jonat\.cursor\projects\e-Atelier\assets\ornament_divider.png' 'e:\Atelier\src\assets\ornament_divider.png' 60 245 904 180 880 175
