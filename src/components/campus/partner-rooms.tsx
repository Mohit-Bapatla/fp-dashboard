"use client";

import { GardenArt } from "./artwork";
import { StoryAddress } from "./story-link";
import { Readout, usePreview } from "./preview";
import story from "./public-story.module.css";
import css from "./partners.module.css";

const rooms = [
  {
    name: "Clinical",
    art: "clinical",
    lead: "What can a student observe?",
    idea: "A clinic could invite students to shadow a clinician.",
    example:
      "Name the supervisor, the parts of a visit students may observe, and any consent, privacy or training requirements.",
  },
  {
    name: "Research",
    art: "research",
    lead: "What will students investigate?",
    idea: "A lab could offer a mentored literature review.",
    example:
      "Describe the research question, what students will produce, how often they’ll meet a mentor and which skills they’ll need.",
  },
  {
    name: "Service",
    art: "service-day",
    lead: "What does the community need?",
    idea: "A nonprofit could organize a supply drive.",
    example:
      "Explain the service tasks on each shift, who supervises volunteers, what training is provided and how students can take part safely.",
  },
] as const;

export function PartnerRooms() {
  const { index, choice } = usePreview();
  return (
    <div className={css.showcase}>
      <h2 className={css.prompt}>
        Choose a program to see what to include in your inquiry.
      </h2>
      <div
        className={`${story.interactive} ${css.rooms}`}
        role="group"
        aria-label="Choose a program focus"
      >
        {rooms.map((room, position) => (
          <button
            key={room.name}
            type="button"
            {...choice(position, "host-example")}
          >
            <GardenArt
              name={room.art}
              eager
              sizes="(max-width: 700px) 29vw, (max-width: 1175px) 26vw, 326px"
            />
            <span>{room.name}</span>
          </button>
        ))}
      </div>
      <div className={`${story.dark} ${css.example}`} data-preview-panel>
        <Readout index={index} id="host-example" className={story.interactive}>
          {rooms.map((room) => (
            <div className={css.exampleCopy} key={room.name}>
              <h3>{room.lead}</h3>
              <p>
                <strong>{room.idea}</strong> {room.example}
              </p>
            </div>
          ))}
        </Readout>
        <noscript>
          {rooms.map((room) => (
            <div className={css.exampleCopy} key={room.name}>
              <h3>
                {room.name} · {room.lead}
              </h3>
              <p>
                {room.idea} {room.example}
              </p>
            </div>
          ))}
        </noscript>
        <div className={css.email}>
          <p>
            Include your organization, location, dates, capacity, eligibility,
            deadline and application instructions.
          </p>
          <StoryAddress office="partnerships" />
        </div>
      </div>
      <p className={`${story.note} ${css.hosts}`}>
        We welcome inquiries from hospitals, clinics, schools, labs,
        universities and community or workforce programs.
      </p>
    </div>
  );
}
