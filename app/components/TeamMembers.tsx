'use client';

import Image from 'next/image';
import { useState } from 'react';
import WorkType from './WorkType';

interface TeamMember {
  uid: string;
  name: string;
  roles: string[];
  image: {
    src: string;
    width: number;
    height: number;
    blurDataURL: string;
    alt: string;
  };
}

function MemberCard({ member, index }: { member: TeamMember; index: number }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <a
      href={`https://monopo.london/team/${member.uid}`}
      target="_blank"
      rel="noopener noreferrer"
      className={`col team-item${index % 2 === 1 ? ' is-offset' : ''}`}
    >
      <div
        className="team-item-img"
        style={{ backgroundImage: member.image.blurDataURL ? `url(${member.image.blurDataURL})` : undefined }}
      >
        <Image
          src={member.image.src}
          width={member.image.width}
          height={member.image.height}
          alt={member.image.alt}
          sizes="(max-width: 767px) 80vw, (max-width: 979px) 32vw, 31vw"
          placeholder={member.image.blurDataURL ? 'blur' : 'empty'}
          blurDataURL={member.image.blurDataURL || undefined}
          onLoad={() => setLoaded(true)}
          className={`team-photo${loaded ? ' is-loaded' : ''}`}
          draggable={false}
        />
      </div>
      <div className="team-item-info">
        <h3 className="team-item-title team-h4">
          <WorkType text={member.name} />
        </h3>
        <ul className="team-item-roles micro team-tracking">
          {member.roles.map((role, roleIndex) => (
            <li key={roleIndex}>{role}</li>
          ))}
        </ul>
      </div>
    </a>
  );
}

export default function TeamMembers({
  title,
  members,
}: {
  title: string;
  members: TeamMember[];
}) {
  return (
    <section className="team-members container" id="london-team" aria-labelledby="team-members-title">
      <div className="row">
        <div className="col team-members-title-col">
          <div className="team-title">
            <div className="row">
              <div className="col team-title-arrow">
                <span className="h2" aria-hidden="true">→</span>
              </div>
              <div className="col team-title-text">
                <h2 id="team-members-title" className="h2">
                  <WorkType text={title} />
                </h2>
              </div>
            </div>
          </div>
        </div>
        <div className="col team-members-grid-col">
          <div className="row">
            {members.map((member, index) => (
              <MemberCard key={member.uid} member={member} index={index} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
