// Automated media tests still decode, time and play the original media in
// Chromium. Route output to the virtual sink on machines with no audio device.
// This affects the test process only. Use LUMING_AUDIO_TEST=device for a
// separate run on a host with a functioning audio output.
const device=process.env.LUMING_AUDIO_TEST==='device'
module.exports={channel:'chrome',args:device?[]:['--disable-audio-output']}
console.log('Chrome audio output: '+(device?'system device':'virtual (no physical output tested)'))
