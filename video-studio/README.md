# Nova video asset studio

This isolated Remotion workspace renders reusable, silent 720p MP4 clips. The production interview page plays the generated clips with a standard HTML `<video>` element; it does not bundle Remotion Player or render video during a session.

The current source is the generated Nova still at `public/nova-interview-room-demo-v2.png`. These clips use only gentle camera framing changes. They do **not** animate facial expressions or synchronize mouth movement to speech. To create authentic listening and speaking footage, replace the still with owned, licensed or consented source footage of the same presenter and render again.

## Commands

```sh
npm ci --cache /private/tmp/interviewspace-remotion-cache
npm run preview
npm run render
```

`npm run render` writes six reusable clips and a manifest to `../dist/assets/interviewer/nova/`. It uses Remotion first; on macOS, if the Remotion headless browser cannot load its composition, it falls back to local AVFoundation encoding. Set `REMOTION_SKIP_BROWSER=1` to use that native image-based fallback directly. Rendering makes no paid API calls. The main website build remains independent of this package.

The generated clips are silent H.264 MP4s, five seconds each, at 1280×720 and 24 fps. The six current clips occupy about 2.2 MB total. A fresh interview can fetch up to roughly that much video data; at 10,000 uncached interview sessions, plan for up to about 22 GB of monthly transfer before caching. The hosting provider may bill egress under its own terms. Browser speech uses no separate per-minute TTS API.

Remotion's published free license covers individuals and organizations of up to three people; check the current terms if the contributing team grows. No avatar provider is configured here.
