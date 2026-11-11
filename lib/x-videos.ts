// Video posts from x.com/DisturbedCoin, picked by hand on 2026-11-11: product demos and explainers only.
// X has no free feed, so this list does not update on its own. Add a post by copying its id from the URL
// and the preview path from the video's poster image.
export type XVideo = { id: string; date: string; title: string; poster: string };

const p = (path: string) => `https://pbs.twimg.com/amplify_video_thumb/${path}.jpg`;

export const xVideos: XVideo[] = [
  { id: "2118157022579339731", date: "2026-11-05", title: "Founders build something real, then nobody hears about it", poster: p("2118156407623081984/img/6aw4IK20XccdwH3Y") },
  { id: "2115594812288356836", date: "2026-10-29", title: "Private receipts with Zcash", poster: p("2115594578464014336/img/6xmjLp41BGMdFj4A") },
  { id: "2114662635052708157", date: "2026-10-26", title: "Brewing something with QVAC", poster: p("2114662168796794880/img/tRdI_DW7IRvdYgYx") },
  { id: "2111846399658836326", date: "2026-10-18", title: "What exactly is Floatless?", poster: p("2111845821545103360/img/oQIZeWz_br7CtvA_") },
  { id: "2109896509370085514", date: "2026-10-13", title: "Everyone's got a call. Nobody keeps score.", poster: p("2109895267604389888/img/PcG9X1G5khNsca5W") },
  { id: "2106878911648878932", date: "2026-10-04", title: "Postmark Square: a walkable Zcash town where every payment is a letter", poster: p("2106878469774741504/img/Fz9UB8HIlQUR2Li8") },
  { id: "2103215755412263283", date: "2026-09-24", title: "You hit send. Then spot the private detail you missed.", poster: p("2103215523961966592/img/3bpSbvGHeo06xdR7") },
  { id: "2097451197107941675", date: "2026-09-08", title: "Position Agent, for the Binance Agent OS Mini Hackathon", poster: p("2097450717720227840/img/FxD3j4vzm1Xdwbhz") },
  { id: "2094570499539964285", date: "2026-08-31", title: "Content strategy is rarely the bottleneck. Execution is.", poster: p("2094569482119163904/img/H5PJVc-syxp5mAOv") },
  { id: "2088699173193318691", date: "2026-08-15", title: "Couldn't find a good teleprompter app, so I built mine", poster: p("2088698908016787457/img/D-oOBuN9vKqKrPJD") },
  { id: "2082010410178212215", date: "2026-07-28", title: "Stash: a private intelligence inbox for your Mac", poster: p("2082008423550398464/img/91L3T_Vor2qZlQ3u") },
  { id: "2081836518872645861", date: "2026-07-27", title: "Will this actually pass review? Why I built Hadal", poster: p("2081836426501496832/img/aLqMWIRXUw5EDA8c") },
  { id: "2075182845534806067", date: "2026-07-09", title: "How does Leash work?", poster: p("2069191062430646272/img/wYE-GKxNnk7GoG6E") },
  { id: "2071540507545592265", date: "2026-06-29", title: "Most Solana transaction infra: guess a fee, spray RPCs, and hope", poster: p("2071539417919967232/img/Ba0g_LT0OtA6Papv") },
  { id: "2068824198324101513", date: "2026-06-21", title: "Wifi off: ask Leash anything, built on the QVAC SDK", poster: p("2068823500266131456/img/U-ouZ1SFmM90kbIF") },
];
