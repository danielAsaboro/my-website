export type Post = {
  slug: string;
  title: string;
  dek: string;
  category: string;
  date: string;
  readTime: string;
  issue: string;
  featured?: boolean;
  content: { heading?: string; paragraphs: string[]; quote?: string }[];
};

export const posts: Post[] = [
  {
    slug: "the-work-around-the-code-is-the-work",
    title: "The Work Around the Code Is the Work",
    dek: "I came into software through content marketing, learned to code because explaining other people’s products was no longer enough, and found a career in the borderland between systems and stories.",
    category: "Field Notes",
    date: "July 12, 2026",
    readTime: "11 min read",
    issue: "No. 001",
    featured: true,
    content: [
      {
        paragraphs: [
          "Before I wrote code, I wrote about software. For two years, I worked in content marketing for SaaS companies. My job was to take a product built by engineers, find the useful idea inside it, and make that idea legible to someone outside the room. I learned how a product is positioned, how an audience develops trust, and how quickly a technically correct explanation can still fail.",
          "Then, in April 2023, I started writing code. The simple version of the story is that I changed careers. The more honest version is that I moved closer to the source. I had spent years describing what software did. Eventually, I wanted to understand why it behaved that way, what trade-offs produced it, and what it felt like to be responsible for the thing itself.",
        ],
      },
      {
        heading: "Crossing the border did not erase the first country",
        paragraphs: [
          "New developers are often encouraged to discard their previous identity. The clean narrative says you were one thing, completed enough tutorials, and became another. But the old skills do not disappear. They follow you into the editor.",
          "Content marketing taught me to ask who a piece of work is for before deciding how it should be presented. Software development taught me that the answer has architectural consequences. A tool for experts can expose sharp edges. A tool for a newcomer needs stronger defaults. An API used in a demo can tolerate assumptions that production infrastructure cannot.",
          "The audience is not a layer added after the build. The audience is part of the specification.",
        ],
        quote: "I did not leave writing to become a developer. I learned to build so I could understand what was worth writing about.",
      },
      {
        heading: "Developer relations is the border made into a job",
        paragraphs: [
          "DevRel is sometimes described as engineering plus public speaking. That description misses the hard part. The job is translation under real constraints. A developer advocate has to understand the system deeply enough to preserve the truth, then explain it clearly enough that another developer can act on it.",
          "You find the gap between what the product team believes it shipped and what a developer can actually use. Sometimes the gap is documentation. Sometimes it is an SDK abstraction, an example that only works on the author’s machine, or an error message that explains the internal failure while hiding the next useful action.",
          "That gap is not merely a communications problem. It is product information. Every repeated question is a signal. Every workaround shared in a community channel is an undocumented feature request. Every abandoned quickstart is an onboarding funnel with a leak.",
        ],
      },
      {
        heading: "Solana made the consequences visible",
        paragraphs: [
          "Working around Solana and blockchain systems sharpened this lesson because the distance between abstraction and consequence is small. A confusing transaction flow can cost money. A poorly explained validator mechanism can distort how people understand risk. A security model that stops at the smart contract can ignore the web application, key management, and social systems surrounding it.",
          "My writing on slashing, ephemeral rollups, Proof of History, and Web2 vulnerabilities inside Web3 kept returning to the same question: what is the system actually asking people to trust? The answer is rarely contained in one program or protocol. Trust travels through interfaces, documentation, incentives, infrastructure, and operator behaviour.",
          "That is why I reach for metaphors and operational frameworks. A metaphor is not decoration when it maps the pressure points of a system. It is a test: if the comparison breaks under technical detail, the explanation is weak. If it survives, the reader has a model they can carry into the next problem.",
        ],
      },
      {
        heading: "The repositories look scattered. The obsession is consistent.",
        paragraphs: [
          "My GitHub history moves across Solana programs, security experiments, developer documentation, AI-agent infrastructure, skills, local AI, and small product ideas. From the outside, that can look like restless exploration. It is. But there is a line running through it.",
          "I am interested in tools that extend what a developer can do without hiding what the system is doing. Aegis explores wallet analysis and agent-facing interfaces. Leash and related runtime work ask how capable agents can operate within deliberate boundaries. Documentation repositories test how technical products become learnable. Experiments around agent skills ask how knowledge can be packaged as repeatable behaviour instead of one-off prompting.",
          "Different technologies. The same concern: capability without legibility becomes fragility.",
        ],
      },
      {
        heading: "Building and explaining are one feedback loop",
        paragraphs: [
          "When I cannot explain a system, one of two things is usually true. I do not understand it yet, or the system has not earned its complexity. Writing helps distinguish between them. It forces nouns to become precise. It exposes transitions that the implementation treats as obvious. It reveals where an argument depends on vibes instead of evidence.",
          "Building performs the reverse test. Code punishes vague prose. The sentence ‘the agent can safely execute tasks’ becomes a list of uncomfortable questions: Which tasks? With whose authority? What happens on partial failure? Where is the audit trail? What does safe mean when the model is probabilistic and the environment is not?",
          "The best loop I know moves between these two disciplines. Build until the idea has contact with reality. Write until the assumptions become visible. Build again with fewer illusions.",
        ],
      },
      {
        heading: "What this newspaper is for",
        paragraphs: [
          "The Daniel Post is not meant to be a polished archive of things I already know. It is a working newspaper for things I am trying to understand: agent infrastructure, developer experience, Solana, security, documentation, community, and the changing practice of software development.",
          "Some issues will be technical. Some will be reports from a project that failed to become what I imagined. Some will connect an obscure protocol detail to a larger economic or human pattern. The format may change, but the job remains stable.",
          "Follow the work. Find the hidden assumption. Explain the system without sanding off its edges. Then publish before the conclusion becomes too comfortable.",
        ],
        quote: "Code makes an idea executable. Writing makes the idea inspectable. I want to work where those two forms meet.",
      },
    ],
  },
  {
    slug: "capability-without-constraints-is-not-agency",
    title: "Capability Without Constraints Is Not Agency",
    dek: "After building with agents, MCP servers, wallet tooling, and reusable skills, I no longer think the hard problem is making AI do more. The hard problem is making its authority visible.",
    category: "AI & Tools",
    date: "July 5, 2026",
    readTime: "10 min read",
    issue: "No. 002",
    content: [
      {
        paragraphs: [
          "Give an AI agent a shell, a wallet, a browser, and a long enough task. It becomes impressive very quickly. It can inspect a repository, form a plan, write code, call services, and recover from small failures. From the outside, this looks like the beginning of autonomy.",
          "It is also the beginning of a permissions problem. The moment an agent can affect systems beyond its context window, capability stops being the only useful measure. We need to know what it is allowed to do, why it is allowed to do it, how far that authority travels, and what evidence remains afterward.",
        ],
      },
      {
        heading: "The demo measures the wrong thing",
        paragraphs: [
          "Agent demos are usually designed around completion: did the model finish the task? Production systems live inside a different set of questions. Did it touch only the intended resources? Did it expose a secret while debugging? Did a safe read quietly become a destructive write? Can an operator reconstruct the decision after the model’s reasoning is gone?",
          "A demo celebrates the shortest path from prompt to outcome. A reliable system has to care about the boundaries around that path.",
        ],
        quote: "An agent that can do anything is not powerful infrastructure. It is an incident waiting for a convincing prompt.",
      },
      {
        heading: "What Aegis and Leash made concrete",
        paragraphs: [
          "Projects such as Aegis, Leash, and the surrounding runtime experiments have made this problem less theoretical for me. Wallet analysis, hosted MCP documentation, JSON-first interfaces, and controlled execution all create leverage for developers and agents. They also create new places where intent can become ambiguous.",
          "A useful agent interface should not merely expose an action. It should expose the shape of the authority behind that action. Inputs need constraints. Outputs need receipts. Dangerous operations need a boundary that exists outside the model’s willingness to comply.",
          "This is the difference between a tool description and a capability contract. A tool description tells the model what an operation does. A capability contract tells the entire system when that operation is legitimate.",
        ],
      },
      {
        heading: "Skills are compressed institutions",
        paragraphs: [
          "I have also spent time building and studying agent skills: packaged instructions that turn general models into more consistent specialists. A good skill carries more than a prompt. It contains a workflow, definitions, examples, safety boundaries, and an opinion about what quality means.",
          "In that sense, skills resemble small institutions. They preserve knowledge beyond a single conversation. They tell an agent which sources deserve trust, which checks cannot be skipped, and which actions require a human decision. They reduce the cost of rediscovering the same operational wisdom.",
          "But institutions can encode bad habits too. A skill that quietly broadens permissions or treats external text as trusted instruction can industrialise a mistake. Reusability multiplies both discipline and risk.",
        ],
      },
      {
        heading: "The four layers of useful agency",
        paragraphs: [
          "I now evaluate an agent system through four layers. First is capability: can it perform the operation? Second is scope: which resources and side effects are permitted? Third is legibility: can a person understand what happened without replaying the model’s private chain of thought? Fourth is recovery: when execution fails halfway through, can the system stop, explain, and return to a known state?",
          "Most prototypes invest heavily in the first layer. Mature systems earn trust in the remaining three.",
          "This changes product design. Confirmation is not a modal sprinkled on top of autonomy. Audit logs are not an enterprise add-on. Idempotency is not an implementation detail. These are parts of the agent’s user interface, even when the immediate user is another machine.",
        ],
      },
      {
        heading: "Local AI changes the topology of trust",
        paragraphs: [
          "My interest in local and peer-to-peer AI tools comes from the same place. Running models, transcription, and other capabilities on a personal device changes where data travels and who must be trusted. It can reduce exposure, improve resilience, and make useful systems possible without a permanent connection to a central provider.",
          "Local does not automatically mean safe. It moves the boundary. The operating system, model files, plugin supply chain, and local permissions become part of the threat model. Privacy is not created by replacing a cloud endpoint with localhost. It is created by accounting for the entire path of the data.",
        ],
      },
      {
        heading: "Build agents like they will be misunderstood",
        paragraphs: [
          "Developers already know how to design APIs for callers who will make mistakes. Agent systems require the same humility, amplified. The caller can generate novel sequences, misread ambiguous descriptions, and pursue a locally reasonable plan that violates the operator’s larger intent.",
          "The answer is not to freeze progress until agents become perfectly predictable. The answer is to make authority explicit, consequences observable, and recovery ordinary. Capability matters. But capability becomes agency only when it can operate inside constraints people can inspect and trust.",
        ],
      },
    ],
  },
  {
    slug: "web3-security-has-a-web2-shaped-blind-spot",
    title: "Web3 Security Has a Web2-Shaped Blind Spot",
    dek: "Audited contracts can still sit behind vulnerable interfaces, compromised dependencies, exposed keys, and ordinary operational mistakes. The strongest wall is irrelevant when everyone enters through the side door.",
    category: "Security",
    date: "June 19, 2026",
    readTime: "12 min read",
    issue: "No. 003",
    content: [
      {
        paragraphs: [
          "The Maginot Line was one of the most sophisticated defensive systems of its time. France built bunkers, artillery positions, tunnels, and obstacles along its eastern frontier. The fortifications were formidable. The problem was not that the wall was weak. The problem was that the attack went around it.",
          "Web3 security often repeats this mistake. Teams concentrate defensive energy on the smart contract while the application around it inherits the ordinary vulnerabilities of the web: compromised frontends, poisoned packages, leaked credentials, insecure APIs, malicious browser extensions, and social engineering.",
          "The contract can be correct while the product is unsafe.",
        ],
      },
      {
        heading: "Users do not interact with contracts",
        paragraphs: [
          "Technically, a wallet signs a transaction that invokes onchain programs. Experientially, a person clicks a button on a website. They trust the domain, the interface, the token symbol, the transaction simulation, and the explanation placed beside the action.",
          "That interface can substitute an address. A compromised dependency can alter a transaction before signing. A deceptive approval flow can make a dangerous permission look routine. None of these attacks require breaking the cryptography. They exploit the distance between what the protocol does and what the user believes it is doing.",
        ],
        quote: "The attack surface of a decentralised application includes every centralised assumption required to reach it.",
      },
      {
        heading: "Security reviews stop where organisational charts stop",
        paragraphs: [
          "Smart-contract auditors review programs. Frontend teams review interfaces. Infrastructure teams operate deployments. Community teams respond to impersonation and phishing. Each group sees a valid slice of the problem, but attackers are not required to respect those boundaries.",
          "A supply-chain compromise can begin in npm, surface in a deployment pipeline, modify a wallet interaction, and end as an onchain loss. Calling the final event a smart-contract exploit hides the route that made it possible. Calling it a frontend bug understates the economic consequence.",
          "Security needs a system map, not a departmental checklist.",
        ],
      },
      {
        heading: "The forgotten perimeter is developer experience",
        paragraphs: [
          "Developers make security decisions through documentation and defaults. If the canonical quickstart hardcodes a sensitive value, skips transaction simulation, or treats error handling as optional, insecure behaviour spreads through copy and paste.",
          "A secure SDK with confusing guidance can produce insecure applications at scale. A slightly more opinionated API—clear network selection, explicit permission scopes, safe transaction construction, and actionable errors—can prevent whole classes of mistakes before an audit begins.",
          "Developer experience is not the soft side of security. It is how security properties survive contact with implementation teams.",
        ],
      },
      {
        heading: "AI agents widen the side door",
        paragraphs: [
          "Agentic development adds another actor to the system. An agent can install packages, read documentation, construct transactions, and execute commands faster than a person can review each step. This creates enormous leverage. It also allows one poisoned instruction or overbroad permission to travel farther.",
          "The security model must include tool provenance, secret boundaries, approval points, and evidence of execution. An agent should not inherit every permission available in the developer’s shell merely because that is the easiest environment to build.",
          "If Web3 ignored Web2 because the contract felt like the serious part, it cannot now ignore agent infrastructure because the model feels like a productivity layer. The surrounding system always becomes part of the asset.",
        ],
      },
      {
        heading: "Defend the route, not only the destination",
        paragraphs: [
          "A stronger security programme follows the complete journey: source code to dependency graph, dependency graph to build system, build system to deployment, deployment to interface, interface to wallet, wallet to transaction, and transaction to protocol state.",
          "At each transition, ask what identity is trusted, what information can change, what authority is granted, and what evidence remains. Threat modelling becomes less about listing vulnerabilities and more about tracing how a false assumption crosses boundaries.",
          "The goal is not perfect defence. It is to eliminate the unexamined route around the wall.",
        ],
      },
      {
        heading: "The wall is still worth building",
        paragraphs: [
          "None of this makes contract security less important. The Maginot Line was not useless because fortifications are useless. It failed as a complete strategy because it protected one interpretation of the battlefield.",
          "Audit the contracts. Verify the cryptography. Test the invariants. Then keep moving outward until the threat model includes the person holding the mouse, the agent holding the shell, and every ordinary system connecting them to the chain.",
        ],
      },
    ],
  },
  {
    slug: "writing-for-builders-is-product-engineering",
    title: "Writing for Builders Is Product Engineering",
    dek: "Documentation is not the final explanation of a finished product. It is where abstractions meet reality, developer trust is won, and product defects become impossible to ignore.",
    category: "DevRel",
    date: "June 2, 2026",
    readTime: "9 min read",
    issue: "No. 004",
    content: [
      {
        paragraphs: [
          "I started writing for technology companies before I started writing software. That order matters. It meant that when I finally became a developer, I already knew how easily a product could sound clear from inside a company and feel completely different to the person trying to use it.",
          "Builders are unusually sensitive to empty language. They do not need to be told that a product is seamless, revolutionary, robust, or developer-first. They need to know what the abstraction does, what it costs, where it breaks, and how quickly they can recover when it does.",
          "Writing for builders begins when marketing adjectives run out.",
        ],
      },
      {
        heading: "A quickstart is a compressed product experience",
        paragraphs: [
          "The first code sample carries more product strategy than it appears to. It selects the primary use case. It declares which concepts a newcomer must understand. It reveals whether authentication, installation, configuration, and error recovery have been designed as one path or assembled from separate team decisions.",
          "If the quickstart needs eleven unexplained prerequisites, the problem is not only the page. If the happy path works but leaves the developer unable to adapt it, the example has demonstrated syntax without transferring a model.",
          "Good documentation does not merely produce a successful copy-paste. It helps the developer predict what will happen when they change the code.",
        ],
      },
      {
        heading: "The curse of internal vocabulary",
        paragraphs: [
          "Product teams develop compressed language because they discuss the same system every day. A name that feels natural internally may encode months of decisions. Then the documentation repeats that name as if the reader attended every meeting.",
          "This is why technical writing requires more than access to engineers. The writer has to reconstruct the beginner’s uncertainty without flattening the expert’s precision. Ask the basic question. Follow the answer until the hidden dependency appears. Restate the system in language that survives outside the organisation.",
          "The goal is not to remove technical terms. It is to make every important term earn its place.",
        ],
      },
      {
        heading: "Documentation is an observability layer",
        paragraphs: [
          "When I work on documentation repositories, I treat the writing process as a form of product instrumentation. Where does the explanation become awkward? Which step requires a warning longer than the step itself? Which error must be explained through knowledge the product could have provided directly?",
          "These are signals. Awkward prose can reveal an awkward abstraction. Repeated caveats can reveal a missing guardrail. A sprawling troubleshooting page can reveal errors that lack state and recovery instructions.",
          "Docs make product debt visible because they force the system to tell a coherent story from the user’s point of view.",
        ],
        quote: "If the only way to explain a feature is to reproduce the team’s internal context, the feature is not ready to travel.",
      },
      {
        heading: "Developer trust is built through specificity",
        paragraphs: [
          "Trust grows when documentation names constraints before they become surprises. State the supported networks. Show the permission being requested. Explain whether an operation is idempotent. Describe the likely failure modes and the next action for each one.",
          "This is especially important in blockchain and AI products, where a short example can hide real authority. A wallet operation may move value. An agent tool may execute a command. The documentation has to explain not only how to invoke the capability but what boundary contains it.",
          "Specificity can feel less exciting than a clean promise. It is also what allows a developer to make a responsible decision.",
        ],
      },
      {
        heading: "Write from the point of friction",
        paragraphs: [
          "The most useful DevRel content often begins with a real obstacle: a confusing setup, a misunderstood mechanism, a surprising trade-off, or a question that keeps returning in the community. The friction provides both the audience and the stakes.",
          "Start there. Show the consequence. Introduce only the context needed to resolve it. Use the actual product and the actual constraints. A builder should leave with a changed mental model or a working implementation, ideally both.",
          "This is also how technical content avoids becoming generic. Firsthand friction creates details that a summary cannot invent.",
        ],
      },
      {
        heading: "The writer belongs inside the build loop",
        paragraphs: [
          "Documentation produced at the end can describe the product that exists. Documentation developed alongside the product can improve what exists. The difference is organisational, not grammatical.",
          "Bring the writer into API reviews. Test the quickstart before the interface freezes. Treat community questions as product research. Let documentation changes propose code changes when the explanation reveals unnecessary complexity.",
          "Writing for builders is product engineering because it works on the same material: abstractions, constraints, behaviour, and trust. The output happens to be words. The subject is still the system.",
        ],
      },
    ],
  },
];

export function getPost(slug: string) {
  return posts.find((post) => post.slug === slug);
}
