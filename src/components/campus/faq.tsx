"use client";

import { ArrowDown, ArrowUp, Plus, Search, X as CloseIcon } from "lucide-react";
import {
  Closing,
  questionGroups,
  ObjectArt,
  GuideLink,
  questions,
} from "./shared";
import * as React from "react";
import { siteConfig } from "@/lib/site-config";
import { CampusLink } from "./campus-link";
import { secondaryButtonClass } from "@/components/marketing/page-shell";
import { Accordion } from "@base-ui/react/accordion";

const topics = [
  "bag",
  "scope",
  "experience/guide",
  "hospital",
  "guide/event",
  "experience/letter",
];

function Questions({
  items,
  topic,
}: {
  items: typeof questions;
  topic: string;
}) {
  return (
    <React.Fragment>
      <Accordion.Root
        aria-label={`${topic} questions`}
        className="gd-switch gd-leaves"
        multiple
      >
        {items.map((item) => (
          <Accordion.Item key={item.id} className="gd-leaf" value={item.id}>
            <Accordion.Header>
              <Accordion.Trigger>
                <span>{item.question}</span>
                <Plus size={20} aria-hidden />
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel className="gd-answer">
              <p>{item.answer}</p>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>
      <noscript>
        {items.map((item) => (
          <details key={item.id} className="gd-leaf">
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </noscript>
    </React.Fragment>
  );
}

function QuestionDesk() {
  const [query, setQuery] = React.useState(""),
    searchInput = React.useRef<HTMLInputElement>(null),
    words = query.trim().toLowerCase().split(/\s+/),
    groups = questionGroups.map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        words.every((word) =>
          [group.title, item.question, item.answer]
            .join(" ")
            .toLowerCase()
            .includes(word),
        ),
      ),
    })),
    total = groups.reduce((count, group) => count + group.items.length, 0),
    searching = !!query.trim();
  function clearSearch() {
    setQuery("");
    searchInput.current?.focus({
      preventScroll: true,
    });
  }
  return (
    <div className="gd gd-questions">
      <div className="gd-directory" id="topics">
        <div className="gd-wrap">
          <div className="gd-question-head">
            <div>
              <p className="gd-label">Frequently asked questions</p>
              <h1>
                {"How can we "}
                <em>help?</em>
              </h1>
            </div>
            <div>
              <div
                className="gd-switch gd-lookup"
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
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Find a question or answer"
                  autoComplete="off"
                />
                {!!query && (
                  <button
                    type="button"
                    onClick={clearSearch}
                    aria-label="Clear search"
                  >
                    <CloseIcon aria-hidden size={19} />
                  </button>
                )}
              </div>
              <div className="gd-faq-links">
                <GuideLink href={siteConfig.contact.generalSupport.href}>
                  Contact support
                </GuideLink>
                <GuideLink href="/opportunities">
                  Explore opportunities
                </GuideLink>
              </div>
            </div>
          </div>
          <nav aria-label="FAQ categories" className="gd-tiles">
            {groups.map((group, index) => (
              <CampusLink
                key={group.id}
                className="gd-topic"
                href={"#" + group.id}
                hidden={!group.items.length}
              >
                <ObjectArt name={topics[index]} />
                <span>{group.title}</span>
                <ArrowDown aria-hidden size={15} />
              </CampusLink>
            ))}
          </nav>
          <div className="gd-results" role="status">
            {searching &&
              (total
                ? total +
                  (total === 1 ? " matching question" : " matching questions")
                : "No matching questions. Try a shorter phrase or clear your search.")}
          </div>
        </div>
      </div>
      <div className="gd-wrap gd-volumes">
        {groups.map((group, index) => (
          <section
            key={group.id}
            className="gd-volume"
            id={group.id}
            aria-labelledby={group.id + "-label"}
            hidden={!group.items.length}
          >
            <div className="gd-binding">
              <ObjectArt name={topics[index]} />
              <h2 id={group.id + "-label"}>{group.title}</h2>
              <CampusLink href="#topics" className="gd-link">
                {"All topics "}
                <ArrowUp size={16} aria-hidden />
              </CampusLink>
            </div>
            <Questions items={group.items} topic={group.title} />
          </section>
        ))}
        <div className="gd-actions gd-guide-end">
          <p>Always check the host’s official requirements before applying.</p>
          <GuideLink href="/students">For students</GuideLink>
          <GuideLink href="/partners">For partners</GuideLink>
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
    <React.Fragment>
      <script
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(resources),
        }}
        type="application/ld+json"
      />
      <QuestionDesk />
      <Closing
        actions={
          <CampusLink className={secondaryButtonClass} href="/contact">
            Contact Future Physicians
          </CampusLink>
        }
        description="Find the right person for student support, a program partnership or a gift."
        eyebrow="Contact"
        title="Still have a question?"
      />
    </React.Fragment>
  );
}
