export const site = {
  name: "Daniel Asaboro",
  role: "Developer Relations",
  city: "Lagos",
  url: "https://www.danielasaboro.com",
  line: "I make developer videos, write, and build tools.",
  youtubeChannelId: "UCV9lZx6Cn_BDBm1O6aEvO5g",
  githubUser: "danielAsaboro",
  hashnodeFeeds: ["https://danielandblockchain.hashnode.dev/rss.xml", "https://danielandjs.hashnode.dev/rss.xml"],
  series: { name: "Bring AI Home", url: "https://bringaihome.xyz", match: /\|\s*Bring AI Home\s*$/i },
  // Uploads to leave off the site (working cuts, duplicates).
  hiddenVideoIds: ["bGSuAwwhhCo", "miPsbEnCSCE"],
  // Repos to leave off the site.
  hiddenRepos: ["my-website", "danielAsaboro"],
  links: {
    youtube: "https://www.youtube.com/channel/UCV9lZx6Cn_BDBm1O6aEvO5g",
    x: "https://x.com/DisturbedCoin",
    github: "https://github.com/danielAsaboro",
    linkedin: "https://www.linkedin.com/in/daniel-asaboro-162062257/",
    hashnode: "https://hashnode.com/@DanielAsaboro",
  },
} as const;
