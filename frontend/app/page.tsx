"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Download } from "lucide-react";
import { blogAPI } from "@/lib/api";
import { Chip, SectionHeading } from "@/components/ui";

const socialLinks = [
  { href: "https://github.com/suaybkiraci", label: "github" },
  { href: "https://linkedin.com/in/suayb", label: "linkedin" },
  { href: "https://kaggle.com/suayb1", label: "kaggle" },
  { href: "https://instagram.com/suaybkiraci", label: "instagram" },
  { href: "mailto:msuaybkiraci@gmail.com", label: "email" },
];

const toolGroups = [
  {
    icon: "ai",
    title: "ai / ml",
    items: ["Python", "PyTorch", "TensorFlow / Keras", "scikit-learn", "pandas"],
  },
  {
    icon: ">_",
    title: "backend & web",
    items: ["FastAPI", "Django", ".NET / C#", "Next.js", "TypeScript"],
  },
];

const jobs = [
  {
    company: "Perapole",
    role: "AI & Backend Developer",
    period: "2026 – Present",
    current: true,
    description:
      "Working on AI and backend tasks: integrating LLMs into products, building model-backed APIs and developing backend services with FastAPI.",
    tags: ["Python", "FastAPI", "OpenAI"],
  },
  {
    company: "Perapole",
    role: "Full-Stack Developer Intern",
    period: "2025",
    type: "internship",
    description: "Built full-stack features with FastAPI on the backend and Next.js on the frontend.",
    tags: ["FastAPI", "Next.js", "Python", "TypeScript"],
  },
  {
    company: "Stoneity",
    role: "Backend Developer Intern",
    period: "2024",
    type: "internship",
    description: "Developed web backend services with .NET and C#.",
    tags: [".NET", "C#"],
  },
];

const projects = [
  {
    href: "/predict",
    label: "predict · lstm",
    title: "AI stock predict",
    description:
      "An LSTM model trained on BIST price history and Turkish macro indicators. Pick a stock, get a forecast.",
    tags: ["TensorFlow / Keras", "time series"],
    cta: "run model",
  },
  {
    href: "/chat",
    label: "chat · llm",
    title: "Chat with AI",
    description: "Ask questions and get answers powered by Gemini. Available to members after signing in.",
    tags: ["Gemini", "FastAPI"],
    cta: "open chat",
  },
];

interface PostListItem {
  id: number;
  title: string;
  slug: string;
  created_at: string;
  tags?: Array<{ id: number; name: string }>;
}

function TerminalCard() {
  const key = "text-foreground";
  const str = "text-warning";
  return (
    <div className="min-w-0 flex-[1_1_420px] overflow-hidden rounded-[10px] border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-border" />
        <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-border" />
        <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-border" />
        <span className="ml-2 font-mono text-xs text-muted-foreground">suayb@dev: ~</span>
      </div>
      <pre className="overflow-x-auto px-5 pb-6 pt-5 font-mono text-sm leading-7">
        <span className="text-primary">$</span> cat profile.json{"\n"}
        {"{\n"}
        {"  "}<span className={key}>&quot;role&quot;</span>: <span className={str}>&quot;ai engineer&quot;</span>,{"\n"}
        {"  "}<span className={key}>&quot;now&quot;</span>: <span className={str}>&quot;perapole&quot;</span>,{"\n"}
        {"  "}<span className={key}>&quot;focus&quot;</span>: [<span className={str}>&quot;llm&quot;</span>, <span className={str}>&quot;ml&quot;</span>, <span className={str}>&quot;backend&quot;</span>],{"\n"}
        {"  "}<span className={key}>&quot;stack&quot;</span>: [<span className={str}>&quot;python&quot;</span>, <span className={str}>&quot;pytorch&quot;</span>, <span className={str}>&quot;fastapi&quot;</span>]{"\n"}
        {"}\n\n"}
        <span className="text-primary">$</span>{" "}
        <span aria-hidden className="inline-block h-4 w-2 animate-pulse bg-primary align-[-3px] glow-box" />
      </pre>
    </div>
  );
}

export default function Home() {
  const [posts, setPosts] = useState<PostListItem[]>([]);

  useEffect(() => {
    blogAPI
      .list({ limit: 3 })
      .then((data: PostListItem[]) => setPosts(data.slice(0, 3)))
      .catch(() => {});
  }, []);

  return (
    <>
      {/* hero */}
      <section className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-14 px-4 pb-20 pt-16 sm:px-6 lg:px-10 md:pb-22 md:pt-26">
        <div className="flex min-w-0 flex-[1_1_480px] flex-col gap-7">
          <p className="font-mono text-sm text-muted-foreground">
            <span className="text-primary">$</span> whoami
          </p>
          <h1 className="font-mono text-5xl font-extrabold leading-[1.02] tracking-tighter sm:text-[68px]">
            <span className="block text-primary glow-text">AI Engineer</span>
            <span className="block">
              Şuayb<span className="text-primary glow-text">_</span>
            </span>
          </h1>
          <div className="flex flex-wrap gap-3">
            <a href="/CV2025.pdf" download="CV2025.pdf" className="btn-primary min-h-12 px-6 text-[15px]">
              <Download size={16} strokeWidth={2.2} /> download cv
            </a>
            <Link href="/#projects" className="btn-outline min-h-12 px-6 text-[15px]">
              projects <ArrowRight size={16} className="text-primary" />
            </Link>
          </div>
          <ul className="flex flex-wrap gap-x-5 font-mono text-sm">
            {socialLinks.map((item) => (
              <li key={item.label}>
                <a
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="inline-block py-2.5 text-muted-foreground transition hover:text-primary"
                >
                  {item.label} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
        <TerminalCard />
      </section>

      {/* about */}
      <section id="about" aria-labelledby="about-h" className="mx-auto max-w-[1440px] scroll-mt-20 px-4 py-14 sm:px-6 lg:px-10">
        <SectionHeading id="about-h">about</SectionHeading>
        <div className="mt-10 flex flex-wrap gap-x-16 gap-y-12">
          <div className="min-w-0 max-w-[760px] flex-[999_1_520px] space-y-5 text-lg leading-[1.75] text-prose sm:text-[19px]">
            <p>
              Hey! I’m Şuayb, an AI engineer who builds intelligent applications end to end: training models in
              Python, serving them through scalable backend APIs and bringing LLMs into real products.
            </p>
            <p>
              I currently work at <span className="font-semibold text-foreground">Perapole</span>, where I take part
              in AI and backend tasks.
            </p>
            <p>
              This site is my lab: a stock forecasting model I trained, an AI chat, and notes on what I learn along
              the way.
            </p>
            <p>
              If you’d like to get in touch,{" "}
              <Link href="/contact" className="text-primary underline-offset-4 hover:underline">
                let’s connect
              </Link>
              .
            </p>
          </div>

          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-10">
            {toolGroups.map((group) => (
              <div key={group.title}>
                <h3 className="mb-4 flex items-center gap-3 font-mono text-lg font-bold">
                  <span
                    aria-hidden
                    className="flex h-[30px] w-[30px] items-center justify-center rounded-md bg-primary/15 text-[13px] font-extrabold text-primary"
                  >
                    {group.icon}
                  </span>
                  {group.title}
                </h3>
                <ul className="flex flex-wrap gap-2.5">
                  {group.items.map((item) => (
                    <li key={item}>
                      <Chip>{item}</Chip>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* experience */}
      <section aria-labelledby="exp-h" className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10">
        <SectionHeading id="exp-h">experience</SectionHeading>
        <ol>
          {jobs.map((job) => (
            <li key={`${job.company}-${job.period}`} className="flex flex-col gap-3.5 border-b border-border py-9">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1.5">
                <h3 className="text-[26px] font-bold tracking-tight">{job.company}</h3>
                <span className="font-mono text-[15px]">{job.period}</span>
              </div>
              <div className="-mt-1.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5">
                <span className="text-[19px] font-semibold text-primary">{job.role}</span>
                {job.current ? (
                  <span className="inline-flex items-center gap-2 font-mono text-[13px] text-primary">
                    <span aria-hidden className="h-2 w-2 rounded-full bg-primary glow-box" />
                    current
                  </span>
                ) : (
                  <span className="font-mono text-[13px] text-muted-foreground">{job.type}</span>
                )}
              </div>
              <p className="max-w-[860px] text-lg leading-[1.7] text-prose">{job.description}</p>
              <ul className="mt-1 flex flex-wrap gap-2.5">
                {job.tags.map((tag) => (
                  <li key={tag}>
                    <Chip>{tag}</Chip>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      {/* projects */}
      <section id="projects" aria-labelledby="projects-h" className="mx-auto max-w-[1440px] scroll-mt-20 px-4 py-14 sm:px-6 lg:px-10">
        <SectionHeading id="projects-h">projects</SectionHeading>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(300px,100%),1fr))] mt-8 gap-4">
          {projects.map((project) => (
            <Link key={project.href} href={project.href} className="card flex flex-col gap-3 p-8">
              <span className="font-mono text-[13px] text-primary">{project.label}</span>
              <span className="text-2xl font-bold">{project.title}</span>
              <span className="text-muted-foreground">{project.description}</span>
              <span className="mt-1 flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <span key={tag} className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs">
                    {tag}
                  </span>
                ))}
              </span>
              <span className="mt-2 inline-flex items-center gap-2 font-mono text-sm text-primary">
                {project.cta} <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* writing */}
      {posts.length > 0 && (
        <section aria-labelledby="posts-h" className="mx-auto max-w-[1440px] px-4 pb-26 pt-14 sm:px-6 lg:px-10">
          <SectionHeading
            id="posts-h"
            action={
              <Link href="/blog" className="inline-flex items-center gap-2 py-2.5 font-mono text-sm text-primary">
                all posts <ArrowRight size={14} />
              </Link>
            }
          >
            writing
          </SectionHeading>
          <ul>
            {posts.map((post) => (
              <li key={post.id} className="border-b border-border">
                <Link href={`/blog/${post.slug}`} className="group flex flex-wrap gap-x-8 gap-y-1.5 py-6">
                  <span className="w-[110px] font-mono text-sm text-muted-foreground">
                    {post.created_at.slice(0, 10)}
                  </span>
                  <span className="flex min-w-0 flex-[1_1_420px] flex-col gap-1.5">
                    <span className="text-xl font-semibold leading-snug transition group-hover:text-primary">
                      {post.title}
                    </span>
                    {post.tags && post.tags.length > 0 && (
                      <span className="font-mono text-[13px] text-primary">
                        {post.tags.map((tag) => `#${tag.name}`).join(" ")}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
