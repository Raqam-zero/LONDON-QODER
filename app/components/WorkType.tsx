import { Fragment } from 'react';

const ARABIC_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

export default function WorkType({ text }: { text: string }) {
  return text.split('\n').map((line, lineIndex) => (
    <Fragment key={lineIndex}>
      {lineIndex > 0 ? <br /> : null}
      {ARABIC_RE.test(line)
        ? line
        : line.split(' ').map((word, index) => {
            const letter = [...word].find((character, i) => /[oi]/i.test(character) && i > 0 && word[i - 1].toLowerCase() !== 'y');
            return (
              <Fragment key={index}>
                {index > 0 ? ' ' : null}
                {letter
                  ? [...word].map((character, i) => (character === letter ? <i key={i}>{character}</i> : character))
                  : word}
              </Fragment>
            );
          })}
    </Fragment>
  ));
}
