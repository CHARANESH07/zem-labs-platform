$sess = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$ck = New-Object System.Net.Cookie
$ck.Name='zem_session'; $ck.Value='eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjbXNwcjd6dmswMDExd2dhOGN1YzJpOGoxIiwiZW1haWwiOiJhZG1pbkB6ZW1sYWJzIiwibmFtZSI6IkFkbWluIiwib3JnSWQiOiJjbXNwcjd5c3IwMDAwd2dhOGtnaW9hbHJpIiwicm9sZSI6IkFETUlOIiwicHVycG9zZSI6InNlc3Npb24iLCJyZW1lbWJlciI6ZmFsc2UsImlzcyI6InplbS1sYWJzLXBsYXRmb3JtIiwiYXVkIjoiemVtLWxhYnMtaW50ZXJuYWwiLCJpYXQiOjE3ODY2MDc3MTksImV4cCI6MTc4NjYzNjUxOX0.92GaRCKwRfsqlWsGTPIF6OjWA6MdXDKVJBBCnz8x9v4'; $ck.Domain='localhost'; $ck.Path='/'
$sess.Cookies.Add((New-Object System.Uri('http://localhost:3000')),$ck)
