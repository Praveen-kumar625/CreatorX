/* Author: Praveen Kumar Jayswal */
import React, { useId } from 'react';

const NAME = 'Praveen Kumar Jayswal';

function AuthorSeal() {
  const circleId = useId().replace(/:/g, '');
  return (
    <span className="author-seal" aria-hidden="true">
      <svg viewBox="0 0 96 96" role="presentation">
        <defs>
          <path id={circleId} d="M48,48 m-34,0 a34,34 0 1,1 68,0 a34,34 0 1,1 -68,0" />
        </defs>
        <circle className="author-seal-ring" cx="48" cy="48" r="45" />
        <circle className="author-seal-ring author-seal-ring--inner" cx="48" cy="48" r="27" />
        <text className="author-seal-text">
          <textPath href={`#${circleId}`}>PRAVEEN KUMAR JAYSWAL · CREATORX · AUTHOR ·</textPath>
        </text>
        <text className="author-seal-monogram" x="48" y="55" textAnchor="middle">PKJ</text>
      </svg>
    </span>
  );
}

function SplitName() {
  return (
    <strong className="author-name" aria-label={NAME}>
      {NAME.split(' ').map((word, wordIndex) => (
        <span className="author-word" aria-hidden="true" key={`${word}-${wordIndex}`}>
          {word.split('').map((letter, letterIndex) => (
            <span
              className="author-letter"
              style={{ '--author-delay': `${(wordIndex * 7 + letterIndex) * 34}ms` }}
              key={`${letter}-${letterIndex}`}
            >
              {letter}
            </span>
          ))}
        </span>
      ))}
      <span className="author-signature-line" aria-hidden="true" />
    </strong>
  );
}

export default function AuthorCredit({ variant = '', label = 'by' }) {
  const className = `author-credit ${variant ? `author-credit--${variant}` : ''}`;
  const showSeal = ['hero', 'loading', 'auth', 'settings', 'notfound', 'footer'].includes(variant);

  return (
    <p className={className} data-author={NAME}>
      {showSeal && <AuthorSeal />}
      <span className="author-credit-copy">
        <span className="author-kicker">{label}</span>
        <SplitName />
        {variant === 'hero' && <span className="author-role">Author · Designer · Builder</span>}
        {variant === 'settings' && <span className="author-role">CreatorX author &amp; product builder</span>}
        {variant === 'notfound' && <span className="author-role">Every lost page still carries its maker</span>}
      </span>
    </p>
  );
}
