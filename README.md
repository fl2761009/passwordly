# passwordly

$body = '{"secret":"JOIN_SECRET","action":"join","nickname":"testuser","email":"you@example.com"}'
$url = "https://script.google.com/macros/s/AKfycbzAfo6zdLGgDMr4CoJBMs5AGwfpZ2RmR57o387deFPqqjfO915RaxqKRNdEBGUkHctO/exec"
Invoke-RestMethod -Uri $url -Method Post -ContentType "text/plain" -Body $body

$body2 = '{"secret":"JOIN_SECRET","action":"join","nickname":"testuser2","email":"other@example.com"}'
Invoke-RestMethod -Uri $url -Method Post -ContentType "text/plain" -Body $body2


$deliver = '{"secret":"DELIVER_SECRET","action":"deliver","nickname":"testuser2","password":"TempPass1234"}'
Invoke-RestMethod -Uri $url -Method Post -ContentType "text/plain" -Body $deliver
