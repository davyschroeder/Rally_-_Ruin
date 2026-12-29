// The same public files are served locally and in both hosted builds.
export const musicFiles=[
 'surveillance-protocol','watchful-silence','watchful-silence-ii','radio-silence','radio-silence-ii',
 'mechanical-march','mechanical-march-ii','tactical-reset'
].map(name=>'assets/'+name+'.mp3');

export const staticFiles=[
 'index.html','style.css','hud.js','phrases.js','radio.js',
 'assets/voices-tank.js','assets/voices-rig.js','assets/voices-hauler.js','assets/voices-wing.js',
 'assets/voices-team.js','assets/voices-rover.js','assets/voices-lancer.js','assets/voices-siege.js',
 'client.js','training.js','audio.js','explosions.js','simulation.js','fire.js','render.js',
 'assets/fire.webp','assets/Barlow-LICENSE.txt','assets/barlow.ttf','assets/base.webp','assets/north.webp',
 'assets/front.webp','assets/props.webp','assets/mesa.webp','assets/soundbank.js',
 'assets/atlas.webp','assets/sunward.webp','assets/vesper.webp','soundtrack.js',...musicFiles
];
