import { Fragment } from 'react';

export default function WorkType({ text }: { text: string }) {
  return text.split('\n').map((line, lineIndex) => (
    <Fragment key={lineIndex}>
      {lineIndex > 0 ? <br /> : null}
      {line.split(' ').map((word, index) => {
        const letter = [...word].find((character, i) => /[oi]/i.test(character) && i > 0 && word[i - 1].toLowerCase() !== 'y');
        return (
          <Fragment key={index}>
            {index > 0 ? ' ' : null}
            {[...word].map((character, i) => (character === letter ? <i key={i}>{character}</i> : character))}
          </Fragment>
        );
      })}
    </Fragment>
  ));
}
