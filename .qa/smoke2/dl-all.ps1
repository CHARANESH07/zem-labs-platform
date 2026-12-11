$ErrorActionPreference = 'Continue'
$base = 'http://localhost:3000'
$out = 'C:\zemlabsss\New folder\.qa\smoke2'

$resp = Invoke-WebRequest -UseBasicParsing "$base/api/auth/login" -Method Post -ContentType 'application/json' -Body '{"email":"admin@zemlabs","password":"Zemlabs@123"}'
$sess = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$ck = New-Object System.Net.Cookie
$ck.Name = 'zem_session'
$ck.Value = ($resp.Headers.'Set-Cookie' -split ';')[0].Split('=')[1]
$ck.Domain = 'localhost'
$ck.Path = '/'
$sess.Cookies.Add((New-Object System.Uri($base)), $ck)

$map = @{
  invoice   = 'cmsrg65lf000wwgx4qsw6f2f8'
  receipt   = 'cmsrg65x30012wgx4ltfx28a1'
  agreement = 'cmsrg666y001awgx415is3g3m'
  lawyer    = 'cmsrg66go001iwgx4lsx2aclq'
  sow       = 'cmsrg66q4001qwgx4facoquas'
  pack      = 'cmsrg670l0020wgx427kmp22k'
}

foreach ($type in $map.Keys) {
  $id = $map[$type]
  Start-Sleep -Seconds 1
  try {
    $dl = Invoke-WebRequest -UseBasicParsing -WebSession $sess -MaximumRedirection 5 "$base/api/documents/$id/download"
    $bytes = $dl.RawContentStream.ToArray()
    [System.IO.File]::WriteAllBytes("$out\$type-fixed.pdf", $bytes)
    Write-Output "$type => $($dl.StatusCode) bytes $($bytes.Length)"
  } catch {
    Write-Output "$type => ERROR $($_.Exception.Message)"
  }
}