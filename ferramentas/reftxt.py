import subprocess
def ref(PDF, p0, p1):
    out=[]
    for p in range(p0, p1+1):
        out.append(subprocess.run(["pdftotext","-r","72","-x","57","-y","57","-W","397","-H","528","-f",str(p),"-l",str(p),PDF,"-"],capture_output=True,text=True).stdout)
    return "\n".join(out)
