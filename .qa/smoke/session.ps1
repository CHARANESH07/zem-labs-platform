$sess = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$cookie = New-Object System.Net.Cookie
$cookie.Name = 'zem_session'
$cookie.Value = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjbXNwcjd6dmswMDExd2dhOGN1YzJpOGoxIiwiZW1haWwiOiJhZG1pbkB6ZW1sYWJzIiwibmFtZSI6IkFkbWluIiwib3JnSWQiOiJjbXNwcjd5c3IwMDAwd2dhOGtnaW9hbHJpIiwicm9sZSI6IkFETUlOIiwicHVycG9zZSI6InNlc3Npb24iLCJyZW1lbWJlciI6ZmFsc2UsImlzcyI6InplbS1sYWJzLXBsYXRmb3JtIiwiYXVkIjoiemVtLWxhYnMtaW50ZXJuYWwiLCJpYXQiOjE3ODY2MDUyNDcsImV4cCI6MTc4NjYzNDA0N30.FFmDUZIXbJymgshgjiGbAam1r26rLM9nLXll85EB_tA';$cookie.Domain='localhost';$cookie.Path='/';$sess.Cookies.Add((New-Object System.Uri('http://localhost:3000')),$cookie)
