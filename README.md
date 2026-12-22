# passwordly

$body = '{"secret":"4f15843cea247a167bdc37aaa74945284e783e4cc4544a934620c1032d7e5f89","action":"join","nickname":"testuser","email":"you@example.com"}'
$url = "https://script.google.com/macros/s/AKfycbzAfo6zdLGgDMr4CoJBMs5AGwfpZ2RmR57o387deFPqqjfO915RaxqKRNdEBGUkHctO/exec"
Invoke-RestMethod -Uri $url -Method Post -ContentType "text/plain" -Body $body

$body2 = '{"secret":"4f15843cea247a167bdc37aaa74945284e783e4cc4544a934620c1032d7e5f89","action":"join","nickname":"testuser2","email":"other@example.com"}'
Invoke-RestMethod -Uri $url -Method Post -ContentType "text/plain" -Body $body2


$deliver = '{"secret":"c29f5e96fee59c2642255afcb1ec6c7124d96ab6bc3f4a2a06820d789da6f8c6","action":"deliver","nickname":"testuser2","password":"TempPass1234"}'
Invoke-RestMethod -Uri $url -Method Post -ContentType "text/plain" -Body $deliver
