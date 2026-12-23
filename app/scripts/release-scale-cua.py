"""Native smoke/scale comparison. Run only via with-test-library.cjs.
No DOM or CDP automation; all window input and observations use CUA Driver.
Wall time includes driver and AX traversal; it is not renderer frame time.
"""
import hashlib, json, os, pathlib, sqlite3, subprocess, sys, time
root=pathlib.Path(os.environ["LL3NN_TEST_ROOT"]).resolve()
assert (root/".ll3nn-test-root").read_text()=="ll3nn-disposable-v1\n"
library=root/"library.sqlite"
assert pathlib.Path(os.environ["LL3NN_TEST_LIBRARY"]).resolve()==library
assert not library.exists()
app=pathlib.Path(sys.argv[1]).resolve()
label=sys.argv[2]
evidence=pathlib.Path(sys.argv[3]).resolve()
evidence.mkdir(parents=True,exist_ok=True)
# Identical deterministic schema-3 inputs for the two releases.
db=sqlite3.connect(library)
for version in (1,2,3):db.executescript(pathlib.Path(f"migrations/{version:03}.sql").read_text())
with db:
    for size in (2500,10000):
        wid=f"scale-{size}"
        db.execute("INSERT INTO workspaces(id,kind,name,createdAt) VALUES(?,?,?,?)",(wid,"Canvas",f"Scale {size}",size))
        for i in range(size):
            item=f"{wid}-i-{i}";rev=item+"-r";p=item+"-p"
            doc=json.dumps({"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":f"Generated {size} item {i}"}]}]})
            db.execute("INSERT INTO items VALUES(?)",(item,))
            db.execute("INSERT INTO revisions VALUES(?,?,?,?)",(rev,item,doc,i))
            db.execute("INSERT INTO placements(id,workspaceId,itemId,revisionId,sharedRevisionId,x,y,width,kind) VALUES(?,?,?,?,?,?,?,?,?)",(p,wid,item,rev,rev,(i%100)*270,(i//100)*140,220,"text"))
    db.execute("INSERT INTO metadata(key,value) VALUES('activeWorkspace',?),('theme',?)",(json.dumps("scale-2500"),json.dumps("dark")))
db.close()
print(json.dumps({"label":label,"schema":3,"sourceSha256":hashlib.sha256(library.read_bytes()).hexdigest()}),flush=True)
# Copy the chosen executable to the fixture, so the installed bundle is not launched or modified.
bundle=root/"scale.app"
subprocess.run(["ditto",str(app),str(bundle)],check=True)
log=open(evidence/f"{label}-process.log","w")
proc=subprocess.Popen([str(bundle/"Contents/MacOS/ll3nn")],stdout=log,stderr=log)
session=f"ll3nn-scale-{label}"
def cua(tool, args):
    result=subprocess.run(["cua-driver","--socket",os.environ["LL3NN_CUA_SOCKET"],"call",tool,json.dumps({"session":session,**args})],capture_output=True,text=True,timeout=90)
    try:return json.loads(result.stdout)
    except Exception:raise RuntimeError(result.stderr[:500] or result.stdout[:500])
def measure(name,steps,shot=False):
    start=time.monotonic()
    observe={"since":None,"include_screenshot":shot,"max_elements":160}
    if shot:observe["screenshot_out_file"]=str(evidence/f"{label}-{name}.png")
    r=cua("run_steps",{"pid":proc.pid,"window_id":wid,"steps":steps,"delivery_mode":"foreground","observe":observe})
    (evidence/f"{label}-{name}.json").write_text(json.dumps(r,indent=2))
    elapsed=round((time.monotonic()-start)*1000,1)
    print(json.dumps({"label":label,"action":name,"wallMs":elapsed,"ok":r.get("ok"),"failedStep":r.get("failed_step"),"rssKiB":int(subprocess.check_output(["ps","-p",str(proc.pid),"-o","rss="],text=True).strip())}),flush=True)
    return r
try:
    start=time.monotonic();wid=None
    while time.monotonic()-start<30:
        windows=cua("list_windows",{}).get("windows",[])
        win=next((w for w in windows if w["pid"]==proc.pid and w.get("title")=="ll3nn"),None)
        if win:wid=win["window_id"];break
        if proc.poll() is not None:raise RuntimeError("Application exited")
        time.sleep(.4)
    if wid is None:raise RuntimeError("No fixture window")
    print(json.dumps({"label":label,"nativeWindowMs":round((time.monotonic()-start)*1000,1)}),flush=True)
    cua("set_window_frame",{"pid":proc.pid,"window_id":wid,"x":100,"y":33,"width":1280,"height":800})
    for size in (2500,10000):
        measure(f"{size}-open",[{"click":{"role":"button","name":f"Canvas Scale {size}"}},{"expect":{"text":f"Scale {size}"}}],True)
        measure(f"{size}-zoom",[{"click":{"role":"button","name":"Zoom in"}},{"click":{"role":"button","name":"Zoom out"}}])
        measure(f"{size}-fit",[{"click":{"role":"button","name":"Fit all"}}],True)
        measure(f"{size}-origin",[{"click":{"role":"button","name":"Return to origin"}}])
        measure(f"{size}-search",[{"click":{"role":"button","name":"Search (⌘K)"}},{"type_text":{"text":f"Generated {size} item {size-1}"}},{"expect":{"text":f"Generated {size} item {size-1}"}},{"press_key":{"key":"Escape"}}])
        time.sleep(1)
        print(json.dumps({"label":label,"size":size,"mainProcess":subprocess.check_output(["ps","-p",str(proc.pid),"-o","rss=,pcpu="],text=True).strip()}),flush=True)
finally:
    if proc.poll() is None:
        if wid is not None:
            try:cua("invoke_menu",{"pid":proc.pid,"window_id":wid,"path":["ll3nn","Quit ll3nn"],"delivery_mode":"foreground"})
            except Exception:pass
        try:proc.wait(timeout=8)
        except subprocess.TimeoutExpired:proc.terminate();proc.wait(timeout=8)
    log.close()
