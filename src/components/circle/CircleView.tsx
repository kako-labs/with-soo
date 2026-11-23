"use client";

// 담당: Circle·Studio 담당. 시안: app.js renderCircle() + 'membership' / 'table' 액션
import { Icon } from "@/components/ui/Icon";
import { usePreview } from "@/lib/preview-state";
import { useOpenMembership } from "./useOpenMembership";
import { useOpenTable } from "./useOpenTable";

/* eslint-disable @next/next/no-img-element -- 시안과 같은 <img> */
export function CircleView() {
  const { state } = usePreview();
  const openMembership = useOpenMembership();
  const openTable = useOpenTable();

  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">SOO’S CIRCLE</div>
          <h1>
            A little closer, <em>in the Circle.</em>
          </h1>
          <p>Do more than follow along. Have a little part in what happens next.</p>
        </div>
      </div>
      <section className="circle-hero">
        <div>
          <div className="eyebrow">A LITTLE CONNECTION GOES A LONG WAY</div>
          <h2>
            You bring your moment.
            <br />
            <em>Soo brings a little love.</em>
          </h2>
          <p>A personal reaction to your attempt, a voice in the next challenge, and a seat at our monthly table.</p>
          <button className="btn" onClick={() => openMembership()}>
            <Icon name="circle" />
            {state.circle ? "Your Circle preview is active" : "Explore Soo’s Circle"}
          </button>
          <p className="small-print">Membership concept · Explore without a payment</p>
        </div>
        <div className="circle-image">
          <img src="/assets/soo-story.jpg" alt="Soo outdoors" />
          <img className="second-image" src="/assets/rice-2.jpg" alt="A colorful homemade rice bowl" />
        </div>
      </section>
      <div className="circle-perks">
        <article className="perk card">
          <Icon name="heart" />
          <h3>A reaction, just for you.</h3>
          <p>Share one of your attempts and see what Soo notices. Your little effort, personally seen.</p>
        </article>
        <article className="perk card">
          <Icon name="people" />
          <h3>Your say in what’s next.</h3>
          <p>Choose between the things we could try together. Bring an idea of your own to the table.</p>
        </article>
        <article className="perk card">
          <Icon name="message" />
          <h3>Our monthly table.</h3>
          <p>Real attempts, happy accidents, and a little conversation. Come with a question. Leave with company.</p>
        </article>
      </div>
      <div className="member-banner">
        <span>
          <Icon name="calendar" />A little preview of our monthly table
        </span>
        <button className="btn btn-secondary" onClick={() => (state.circle ? openTable() : openMembership())}>
          Take a look
        </button>
      </div>
    </>
  );
}
