# checkout latency note

So, here's what you need to know about Tuesday's checkout slowdown. Let me start by saying this is a great example of the team pulling together.

At 14:02 a deploy replaced the payment config map. The p99 latency on checkout went from 210ms to 1.9s and stayed there for about 40 minutes. The scheduler retries hid it for a while. We rolled the config map back at 14:47 and latency returned to normal.

Honestly? This is probably fine and it still bothers me that we do not know why the old config was that slow. I would not call it fixed. It was decided that a follow-up would happen. The node that served the slow requests was rebuilt on Monday for unrelated reasons, which is probably a coincidence but I am noting it anyway.

This positions us well for the next quarter.
