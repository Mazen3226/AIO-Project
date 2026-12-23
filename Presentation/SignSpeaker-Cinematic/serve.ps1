# SignSpeaker presentation - tiny local web server (no install needed).
# Serves this folder on http://localhost:<port>/ and opens it in the browser.
# Close this window (or press Ctrl+C) to stop it.
param([int]$Port = 8765, [switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.htm' = 'text/html; charset=utf-8'
  '.js' = 'text/javascript; charset=utf-8'; '.mjs' = 'text/javascript; charset=utf-8'
  '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json'
  '.txt' = 'text/plain; charset=utf-8'; '.md' = 'text/plain; charset=utf-8'
  '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.jpeg' = 'image/jpeg'; '.svg' = 'image/svg+xml'
  '.webp' = 'image/webp'; '.ttf' = 'font/ttf'; '.mp4' = 'video/mp4'; '.bin' = 'application/octet-stream'
}

# Find a free port, starting at $Port.
$listener = $null
for ($p = $Port; $p -lt $Port + 20; $p++) {
  $l = New-Object System.Net.HttpListener
  $l.Prefixes.Add("http://localhost:$p/")
  try { $l.Start(); $listener = $l; $Port = $p; break } catch { $l.Close() }
}
if (-not $listener) { Write-Host "Could not open a local port between $Port and $($Port + 19)." -ForegroundColor Red; Read-Host 'Press Enter to close'; exit 1 }

$url = "http://localhost:$Port/"
Write-Host ''
Write-Host '  SignSpeaker presentation'
Write-Host "  Running at $url"
Write-Host ''
Write-Host '  Next / back : arrow keys, space, click, or a presentation clicker'
Write-Host '  Turn a device : drag it with the mouse, or press R'
Write-Host '  Full screen : F          Pause : P          Black screen : B'
Write-Host ''
Write-Host '  Keep this window open while presenting. Close it to stop.'
Write-Host ''
if (-not $NoBrowser) {
  # own window without tabs or address bar when Edge or Chrome is there, else the default browser
  $app = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
  if ($app) { Start-Process -FilePath $app -ArgumentList "--app=$($url)?full", '--start-maximized' } else { Start-Process "$($url)?full" }
}

$rootFull = [System.IO.Path]::GetFullPath($root)
while ($listener.IsListening) {
  try { $ctx = $listener.GetContext() } catch { break }
  $req = $ctx.Request; $res = $ctx.Response
  try {
    $rel = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath).TrimStart('/')
    if ($rel -eq '') { $rel = 'index.html' }
    $path = [System.IO.Path]::GetFullPath((Join-Path $rootFull $rel))
    if (-not $path.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path -LiteralPath $path -PathType Leaf)) {
      $res.StatusCode = 404; $b = [System.Text.Encoding]::UTF8.GetBytes('Not found'); $res.OutputStream.Write($b, 0, $b.Length)
    } else {
      $ext = [System.IO.Path]::GetExtension($path).ToLowerInvariant()
      $res.ContentType = $(if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' })
      $res.Headers.Add('Cache-Control', 'no-cache')
      $res.Headers.Add('Accept-Ranges', 'bytes')
      $fs = [System.IO.File]::OpenRead($path)
      try {
        $len = $fs.Length; $start = 0; $end = $len - 1
        $range = $req.Headers['Range']
        if ($range -and $range -match '^bytes=(\d*)-(\d*)$') {
          if ($Matches[1] -ne '') { $start = [int64]$Matches[1]; if ($Matches[2] -ne '') { $end = [Math]::Min([int64]$Matches[2], $len - 1) } }
          elseif ($Matches[2] -ne '') { $start = [Math]::Max(0, $len - [int64]$Matches[2]) }
          $res.StatusCode = 206
          $res.Headers.Add('Content-Range', "bytes $start-$end/$len")
        }
        $count = $end - $start + 1
        $res.ContentLength64 = $count
        if ($req.HttpMethod -ne 'HEAD') {
          $fs.Position = $start
          $buf = New-Object byte[] 1048576
          while ($count -gt 0) {
            $n = $fs.Read($buf, 0, [int][Math]::Min($buf.Length, $count))
            if ($n -le 0) { break }
            $res.OutputStream.Write($buf, 0, $n); $count -= $n
          }
        }
      } finally { $fs.Close() }
    }
  } catch {
    # the browser cancelled a request (normal for video); keep serving
  } finally {
    try { $res.OutputStream.Close() } catch {}
  }
}
