export interface CuratedResource {
  companyName: string;
  engineeringBlog?: { url: string; description: string };
  githubOrg?: { url: string; description: string };
  openSourceRepos?: { name: string; url: string; description: string }[];
  whyItHelps: string;
}

export function normalizeCompanyName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

export const CURATED_RESOURCES: Record<string, CuratedResource> = {
  google: {
    companyName: "Google",
    engineeringBlog: {
      url: "https://blog.google/technology/developers/",
      description:
        "Google's developer blog covering AI, cloud infrastructure, and engineering practices.",
    },
    githubOrg: {
      url: "https://github.com/google",
      description:
        "Google's open source projects including Go, Angular, and TensorFlow.",
    },
    openSourceRepos: [
      {
        name: "TensorFlow",
        url: "https://github.com/tensorflow/tensorflow",
        description: "End-to-end ML framework",
      },
      {
        name: "Flutter",
        url: "https://github.com/flutter/flutter",
        description: "Cross-platform UI toolkit",
      },
      {
        name: "Go",
        url: "https://github.com/golang/go",
        description: "The Go programming language",
      },
    ],
    whyItHelps:
      "Contributing to Google's OSS shows familiarity with their tech stack. Reading their engineering blog demonstrates awareness of their culture and technical priorities.",
  },
  meta: {
    companyName: "Meta",
    engineeringBlog: {
      url: "https://engineering.fb.com/",
      description:
        "Meta's engineering blog on infrastructure, AI, and developer tools.",
    },
    githubOrg: {
      url: "https://github.com/facebook",
      description:
        "Meta's open source projects including React, PyTorch, and Llama.",
    },
    openSourceRepos: [
      {
        name: "React",
        url: "https://github.com/facebook/react",
        description: "UI library for building web interfaces",
      },
      {
        name: "PyTorch",
        url: "https://github.com/pytorch/pytorch",
        description: "ML framework for research and production",
      },
      {
        name: "Llama",
        url: "https://github.com/meta-llama/llama",
        description: "Open-weight large language models",
      },
    ],
    whyItHelps:
      "Meta prioritizes open source contributions. Active participation in React or PyTorch communities is noticed by their hiring teams.",
  },
  microsoft: {
    companyName: "Microsoft",
    engineeringBlog: {
      url: "https://devblogs.microsoft.com/",
      description:
        "Microsoft's developer blogs covering Azure, .NET, VS Code, and more.",
    },
    githubOrg: {
      url: "https://github.com/microsoft",
      description:
        "Microsoft's open source projects including VS Code, TypeScript, and .NET.",
    },
    openSourceRepos: [
      {
        name: "VS Code",
        url: "https://github.com/microsoft/vscode",
        description: "Popular open-source code editor",
      },
      {
        name: "TypeScript",
        url: "https://github.com/microsoft/TypeScript",
        description: "Typed superset of JavaScript",
      },
      {
        name: "Terminal",
        url: "https://github.com/microsoft/terminal",
        description: "Windows Terminal application",
      },
    ],
    whyItHelps:
      "Microsoft is one of the largest OSS contributors. Contributing to their projects shows alignment with their open-source-first engineering culture.",
  },
  amazon: {
    companyName: "Amazon",
    engineeringBlog: {
      url: "https://aws.amazon.com/blogs/architecture/",
      description:
        "AWS Architecture Blog covering distributed systems and cloud patterns.",
    },
    githubOrg: {
      url: "https://github.com/aws",
      description: "AWS open source SDKs, CDK, and cloud-native tooling.",
    },
    openSourceRepos: [
      {
        name: "AWS CDK",
        url: "https://github.com/aws/aws-cdk",
        description: "Cloud infrastructure as code framework",
      },
      {
        name: "Firecracker",
        url: "https://github.com/firecracker-microvm/firecracker",
        description: "Lightweight microVM for serverless",
      },
    ],
    whyItHelps:
      "Understanding AWS architecture patterns through their blog and contributing to CDK shows initiative and cloud expertise valued by Amazon teams.",
  },
  apple: {
    companyName: "Apple",
    engineeringBlog: {
      url: "https://machinelearning.apple.com/",
      description:
        "Apple's machine learning research blog with papers and technical deep dives.",
    },
    githubOrg: {
      url: "https://github.com/apple",
      description:
        "Apple's open source projects including Swift and foundational frameworks.",
    },
    openSourceRepos: [
      {
        name: "Swift",
        url: "https://github.com/apple/swift",
        description: "The Swift programming language",
      },
      {
        name: "swift-nio",
        url: "https://github.com/apple/swift-nio",
        description: "Event-driven networking framework",
      },
    ],
    whyItHelps:
      "Apple values deep technical expertise. Contributing to Swift or reading their ML research blog shows passion for their ecosystem.",
  },
  netflix: {
    companyName: "Netflix",
    engineeringBlog: {
      url: "https://netflixtechblog.com/",
      description:
        "Netflix Tech Blog covering distributed systems, streaming, and data engineering.",
    },
    githubOrg: {
      url: "https://github.com/Netflix",
      description:
        "Netflix OSS including Zuul, Eureka, and resilience engineering tools.",
    },
    openSourceRepos: [
      {
        name: "Zuul",
        url: "https://github.com/Netflix/zuul",
        description: "API gateway service",
      },
      {
        name: "Conductor",
        url: "https://github.com/Netflix/conductor",
        description: "Microservices orchestration engine",
      },
    ],
    whyItHelps:
      "Netflix's tech blog is legendary in the industry. Familiarity with their OSS and engineering philosophy signals you understand large-scale systems.",
  },
  stripe: {
    companyName: "Stripe",
    engineeringBlog: {
      url: "https://stripe.com/blog/engineering",
      description:
        "Stripe's engineering blog on payments infrastructure, API design, and developer experience.",
    },
    githubOrg: {
      url: "https://github.com/stripe",
      description:
        "Stripe's open source SDKs, libraries, and developer tools.",
    },
    openSourceRepos: [
      {
        name: "stripe-node",
        url: "https://github.com/stripe/stripe-node",
        description: "Node.js library for the Stripe API",
      },
      {
        name: "stripe-react-native",
        url: "https://github.com/stripe/stripe-react-native",
        description: "React Native SDK for Stripe",
      },
    ],
    whyItHelps:
      "Stripe is known for exceptional API design and developer experience. Understanding their patterns shows alignment with their engineering values.",
  },
  airbnb: {
    companyName: "Airbnb",
    engineeringBlog: {
      url: "https://medium.com/airbnb-engineering",
      description:
        "Airbnb Engineering Blog covering frontend, data, and infrastructure.",
    },
    githubOrg: {
      url: "https://github.com/airbnb",
      description:
        "Airbnb's open source projects including their JavaScript style guide and Lottie.",
    },
    openSourceRepos: [
      {
        name: "javascript",
        url: "https://github.com/airbnb/javascript",
        description: "Widely-used JavaScript style guide",
      },
      {
        name: "lottie-web",
        url: "https://github.com/airbnb/lottie-web",
        description: "Render After Effects animations on the web",
      },
    ],
    whyItHelps:
      "Airbnb's JavaScript style guide is an industry standard. Contributing to their projects shows quality-oriented engineering thinking.",
  },
  uber: {
    companyName: "Uber",
    engineeringBlog: {
      url: "https://www.uber.com/en-US/blog/engineering/",
      description:
        "Uber Engineering Blog on real-time systems, mapping, and platform engineering.",
    },
    githubOrg: {
      url: "https://github.com/uber",
      description:
        "Uber's open source projects including visualization and Go libraries.",
    },
    openSourceRepos: [
      {
        name: "deck.gl",
        url: "https://github.com/visgl/deck.gl",
        description: "WebGL-powered data visualization framework",
      },
      {
        name: "cadence",
        url: "https://github.com/uber/cadence",
        description: "Distributed workflow orchestration engine",
      },
    ],
    whyItHelps:
      "Uber builds at massive real-time scale. Reading their blog shows understanding of distributed systems challenges they solve daily.",
  },
  spotify: {
    companyName: "Spotify",
    engineeringBlog: {
      url: "https://engineering.atspotify.com/",
      description:
        "Spotify Engineering Blog covering ML, data, and developer experience.",
    },
    githubOrg: {
      url: "https://github.com/spotify",
      description:
        "Spotify's open source projects including Backstage and Luigi.",
    },
    openSourceRepos: [
      {
        name: "Backstage",
        url: "https://github.com/backstage/backstage",
        description: "Developer portal platform (CNCF project)",
      },
      {
        name: "Luigi",
        url: "https://github.com/spotify/luigi",
        description: "Python pipeline framework for batch jobs",
      },
    ],
    whyItHelps:
      "Backstage is Spotify's biggest OSS success and a CNCF project. Contributing shows you care about developer experience, a core Spotify value.",
  },
  shopify: {
    companyName: "Shopify",
    engineeringBlog: {
      url: "https://shopify.engineering/",
      description:
        "Shopify Engineering Blog on Ruby, React, and commerce at scale.",
    },
    githubOrg: {
      url: "https://github.com/Shopify",
      description:
        "Shopify's open source projects including Polaris and Hydrogen.",
    },
    openSourceRepos: [
      {
        name: "Polaris",
        url: "https://github.com/Shopify/polaris",
        description: "Design system for Shopify admin",
      },
      {
        name: "Hydrogen",
        url: "https://github.com/Shopify/hydrogen",
        description: "React framework for Shopify storefronts",
      },
    ],
    whyItHelps:
      "Shopify values pragmatic engineering. Contributing to Polaris or Hydrogen demonstrates alignment with their merchant-first design philosophy.",
  },
  vercel: {
    companyName: "Vercel",
    engineeringBlog: {
      url: "https://vercel.com/blog",
      description:
        "Vercel Blog covering Next.js, edge computing, and web performance.",
    },
    githubOrg: {
      url: "https://github.com/vercel",
      description:
        "Vercel's open source projects including Next.js and Turborepo.",
    },
    openSourceRepos: [
      {
        name: "Next.js",
        url: "https://github.com/vercel/next.js",
        description: "The React framework for the web",
      },
      {
        name: "Turborepo",
        url: "https://github.com/vercel/turborepo",
        description: "High-performance build system for monorepos",
      },
    ],
    whyItHelps:
      "Vercel is deeply connected to the open source React ecosystem. Active Next.js contributions are directly noticed by their team.",
  },
  cloudflare: {
    companyName: "Cloudflare",
    engineeringBlog: {
      url: "https://blog.cloudflare.com/",
      description:
        "Cloudflare Blog on networking, security, and edge computing.",
    },
    githubOrg: {
      url: "https://github.com/cloudflare",
      description:
        "Cloudflare's open source projects including Workers and Wrangler.",
    },
    openSourceRepos: [
      {
        name: "workers-sdk",
        url: "https://github.com/cloudflare/workers-sdk",
        description: "Wrangler CLI and Workers tooling",
      },
      {
        name: "quiche",
        url: "https://github.com/cloudflare/quiche",
        description: "QUIC and HTTP/3 implementation",
      },
    ],
    whyItHelps:
      "Cloudflare's blog is one of the best in tech for learning about networking and security. It shows deep technical curiosity valued by their team.",
  },
  datadog: {
    companyName: "Datadog",
    engineeringBlog: {
      url: "https://www.datadoghq.com/blog/engineering/",
      description:
        "Datadog Engineering Blog on observability, monitoring, and performance.",
    },
    githubOrg: {
      url: "https://github.com/DataDog",
      description:
        "Datadog's open source agents, integrations, and tracing libraries.",
    },
    openSourceRepos: [
      {
        name: "dd-trace-js",
        url: "https://github.com/DataDog/dd-trace-js",
        description: "JavaScript APM tracer",
      },
      {
        name: "datadog-agent",
        url: "https://github.com/DataDog/datadog-agent",
        description: "The Datadog monitoring agent",
      },
    ],
    whyItHelps:
      "Contributing to Datadog's tracing libraries shows expertise in observability, a core part of their product and engineering culture.",
  },
  github: {
    companyName: "GitHub",
    engineeringBlog: {
      url: "https://github.blog/engineering/",
      description:
        "GitHub Engineering Blog on platform development, security, and developer tools.",
    },
    githubOrg: {
      url: "https://github.com/github",
      description:
        "GitHub's own open source projects including CLI and Actions runners.",
    },
    openSourceRepos: [
      {
        name: "gh",
        url: "https://github.com/cli/cli",
        description: "GitHub's official CLI tool",
      },
      {
        name: "docs",
        url: "https://github.com/github/docs",
        description: "GitHub documentation (great first contribution)",
      },
    ],
    whyItHelps:
      "GitHub literally runs the open source community. Contributing to their projects, especially docs, is a great way to get noticed.",
  },
};
