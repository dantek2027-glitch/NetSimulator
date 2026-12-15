import zipfile,plistlib,sys
with zipfile.ZipFile(sys.argv[1]) as z:
    assert z.testzip() is None
    root="Payload/NetWorld.app/"
    files=["NetWorld","Info.plist","AppIcon60@2x.png","AppIcon60@3x.png","Game/index.html","Game/style.css","Game/engine.js","Game/game.js","Game/physics.js","Game/regions.js"]
    for f in files: assert root+f in z.namelist(),f
    info=plistlib.loads(z.read(root+"Info.plist"))
    assert info["CFBundleIdentifier"]=="io.networld.pixel"
    assert info["CFBundleExecutable"]=="NetWorld"
    assert info["CFBundleVersion"]=="7"
    print("IPA validada: binario, Info.plist, iconos y juego completo offline.")
