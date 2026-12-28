"use client";

import { EmphasizedHeading } from "@/components/shared/emphasized-heading";
import { Accordion } from "@base-ui/react/accordion";
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { siteConfig } from "@/lib/site-config";
import { ObjectArt } from "./artwork";
import { ModelImage } from "./model-image";
import { CampusLink } from "./campus-link";
import { questionGroups, questions } from "./questions";
import guide from "./guide.module.css";
import styles from "./faq.module.css";

const topicArt: Record<string, string> = {
  "student-accounts": "bag",
  opportunities: "scope",
  applications: "experience/guide",
  partners: "hospital",
  "chapters-events": "school",
  "privacy-support": "experience/letter",
};

function Questions({
  items,
  topic,
}: {
  items: typeof questions;
  topic: string;
}) {
  return (
    <>
      <Accordion.Root
        aria-label={`${topic} questions`}
        className={styles.interactive}
        multiple
      >
        {items.map((item) => (
          <Accordion.Item
            key={item.id}
            className={styles.question}
            value={item.id}
          >
            <Accordion.Header>
              <Accordion.Trigger>
                <span>{item.question}</span>
                <Plus size={20} aria-hidden />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel className={styles.answer}>
              <p>{item.answer}</p>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>
      <noscript>
        {items.map((item) => (
          <details key={item.id} className={styles.question}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </noscript>
    </>
  );
}

function TopicLinks({ groups }: { groups: typeof questionGroups }) {
  return (
    <nav aria-label="FAQ categories" className={styles.contents}>
      {groups.map((group) => (
        <CampusLink
          key={group.id}
          href={"#" + group.id}
          onClick={(event) => {
            const menu = event.currentTarget.closest("details");
            if (menu) menu.open = false;
          }}
        >
          {group.title}
          <span>
            <span className="sr-only">Questions </span>
            {group.items.length}
          </span>
        </CampusLink>
      ))}
    </nav>
  );
}

function QuestionDesk() {
  const [query, setQuery] = useState("");
  const searchInput = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const words = query.trim().toLowerCase().split(/\s+/);
  const groups = questionGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const text = [group.title, item.question, item.answer]
          .join(" ")
          .toLowerCase();
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter((group) => group.items.length);
  const total = groups.reduce((count, group) => count + group.items.length, 0);
  const searching = !!query.trim();

  function clearSearch() {
    setQuery("");
    searchInput.current?.focus();
  }

  return (
    <div className={`fp-studio ${guide.guide} ${styles.faq}`}>
      <header className={guide.helpMast} id="topics" tabIndex={-1}>
        <div
          className={`${guide.wrap} ${guide.helpIntro} ${styles.searchLayout}`}
        >
          <EmphasizedHeading
            as="h1"
            before="Frequently asked"
            emphasis="questions"
          />
          <ModelImage
            src="/model/guide/cardfile.webp"
            srcSet="/model/guide/cardfile-sm.webp 440w, /model/guide/cardfile.webp 880w"
            sizes="(max-width: 759px) 27vw, (max-width: 1320px) 31vw, 410px"
            width={880}
            height={581}
            fetchPriority="high"
            alt=""
          />
          <div className={styles.lookup}>
            <div className={styles.interactive}>
              <div
                className={styles.field}
                role="search"
                aria-label="Frequently asked questions"
              >
                <label htmlFor="question-search" className="sr-only">
                  Find a question or answer
                </label>
                <Search aria-hidden size={21} />
                <input
                  type="search"
                  id="question-search"
                  ref={searchInput}
                  value={query}
                  onChange={(event) => {
                    if (menu.current) menu.current.open = false;
                    setQuery(event.target.value);
                  }}
                  placeholder="Find a question or answer"
                  autoComplete="off"
                />
                {!!query && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Clear search"
                  >
                    <X aria-hidden size={19} />
                  </button>
                )}
              </div>
              <div className={styles.results} role="status">
                {!searching
                  ? `${total} questions across ${groups.length} topics`
                  : total
                    ? total +
                      (total === 1
                        ? " matching question"
                        : " matching questions")
                    : "No matching questions. Try a shorter phrase or clear your search."}
              </div>
            </div>
            <CampusLink
              className={guide.link}
              href={siteConfig.contact.generalSupport.href}
            >
              Contact support <ArrowRight aria-hidden size={17} />
            </CampusLink>
          </div>
        </div>
      </header>
      <div className={guide.wrap}>
        {total ? (
          <div className={styles.index}>
            <div className={styles.rail}>
              <p>Browse by topic</p>
              <TopicLinks groups={groups} />
            </div>
            <div>
              <details
                className={styles.mobile}
                ref={menu}
                hidden={groups.length < 2}
              >
                <summary>
                  Browse by topic <ChevronDown size={20} aria-hidden />
                </summary>
                <TopicLinks groups={groups} />
              </details>
              {groups.map((group, index) => (
                <section
                  key={group.id}
                  className={styles.group}
                  id={group.id}
                  tabIndex={-1}
                  aria-labelledby={group.id + "-label"}
                >
                  <div className={styles.groupHead}>
                    <h2 id={group.id + "-label"}>
                      <ObjectArt
                        name={topicArt[group.id] ?? "experience/guide"}
                      />
                      {group.title}
                    </h2>
                    {(searching || index > 0) && (
                      <CampusLink
                        href="#topics"
                        className={guide.link}
                        onClick={() => setQuery("")}
                      >
                        All topics <ArrowUp size={15} aria-hidden />
                      </CampusLink>
                    )}
                  </div>
                  <Questions items={group.items} topic={group.title} />
                </section>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.empty}>
            <h2>Try a single word</h2>
            <p>
              Search for a topic such as “eligibility”, “funding” or “profile”.
            </p>
            <button
              type="button"
              className={guide.button}
              onClick={clearSearch}
            >
              Show all questions
            </button>
            <CampusLink className={guide.link} href="/contact">
              Contact Future Physicians <ArrowRight size={17} aria-hidden />
            </CampusLink>
          </div>
        )}
        <div className={styles.more}>
          <p>Always check the host’s official requirements before applying.</p>
          <CampusLink className={guide.link} href="/opportunities">
            Explore opportunities <ArrowRight size={16} aria-hidden />
          </CampusLink>
          <CampusLink className={guide.link} href="/students">
            For students <ArrowRight size={16} aria-hidden />
          </CampusLink>
          <CampusLink className={guide.link} href="/partners">
            For partners <ArrowRight size={16} aria-hidden />
          </CampusLink>
          {total > 0 && (
            <CampusLink className={guide.link} href="/contact">
              Contact Future Physicians <ArrowRight size={16} aria-hidden />
            </CampusLink>
          )}
        </div>
      </div>
    </div>
  );
}

const resources = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: questions.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
};

export function FAQ() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(resources),
        }}
        type="application/ld+json"
      />
      <QuestionDesk />
    </>
  );
}
