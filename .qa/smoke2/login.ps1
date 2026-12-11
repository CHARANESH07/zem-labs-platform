$base = 'http://localhost:3000'
$resp = Invoke-WebRequest -UseBasicParsing "$base/api/auth/login" -Method Post -ContentType 'application/json' -Body '{"email":"admin@zemlabs","password":"Zemlabs@123"}'
$sess = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$ck = New-Object System.Net.Cookie
$ck.Name = 'zem_session'
$ck.Value = ($resp.Headers.'Set-Cookie' -split ';')[0].Split('=')[1]
$ck.Domain = 'localhost'
$ck.Path = '/'
$sess.Cookies.Add((New-Object System.Uri($base)), $ck)
Write-Output "logged in"
