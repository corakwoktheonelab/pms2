## Dev (OS-Frontend)

### Local dev (static)
```bash
cd apps/OS-Frontend
python3 -m http.server 40000


docker run -d \
  -p 40000:80 \
  --name os-frontend \
  os-frontend



📌 好處：


### 🟢 方案 B：用 script（比 `.vscode` 更乾淨）

加個 `dev.sh`：

```bash
#!/bin/bash
PORT=40000
python3 -m http.server $PORT

chmod +x dev.sh
``` 
````

---

Repository on Gitea
-------------------

This frontend is maintained in Gitea at:

http://10.14.1.14:3003/THEONE/OS-Framework

Clone it with:

```bash
git clone http://10.14.1.14:3003/THEONE/OS-Framework os-frontend-app
```

Then run the local dev instructions above.


