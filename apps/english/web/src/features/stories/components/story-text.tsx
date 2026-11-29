import { Fragment, type ReactNode } from 'react';

// The stories use a small part of Markdown: **bold**, headings, "- " lists and
// tables. Everything is rendered as React text, never as HTML.

// A sound written between slashes, such as /ɡ/ or /eɪ/.
const SOUND = /(\/[^\s/֐-׿]{1,12}\/)/;

// English and sounds inside Hebrew text keep their own left-to-right order.
// Without this the slashes and dots jump to the wrong side.
function Mixed({ text }: { text: string }) {
  if (/[A-Za-z]/.test(text) && !/[֐-׿]/.test(text)) {
    return <bdi dir="ltr">{text}</bdi>;
  }

  return (
    <>
      {text.split(SOUND).map((piece, i) =>
        i % 2 ? (
          <bdi key={i} dir="ltr">
            {piece}
          </bdi>
        ) : (
          <Fragment key={i}>{piece}</Fragment>
        ),
      )}
    </>
  );
}

export function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((part, i) =>
        i % 2 ? (
          <strong key={i}>
            <Mixed text={part} />
          </strong>
        ) : (
          <Mixed key={i} text={part} />
        ),
      )}
    </>
  );
}

const isDivider = (cells: string[]) =>
  cells.every((cell) => /^\s*:?-+:?\s*$/.test(cell));

export function Notes({ text }: { text: string }) {
  const lines = text.split('\n').filter((line) => line.trim());
  const blocks: ReactNode[] = [];

  // Takes the following lines that start with the same mark.
  let at = 0;
  const takeWhile = (mark: string) => {
    const taken: string[] = [];
    while (lines[at]?.startsWith(mark)) taken.push(lines[at++]!);
    return taken;
  };

  while (at < lines.length) {
    const key = at;
    const line = lines[at]!;

    if (line.startsWith('|')) {
      const [header = [], ...rows] = takeWhile('|')
        .map((row) => row.split('|').slice(1, -1))
        .filter((cells) => !isDivider(cells));

      blocks.push(
        <div key={key} className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                {header.map((cell, i) => (
                  <th
                    key={i}
                    scope="col"
                    className="border p-2 text-start bg-accent"
                  >
                    <Inline text={cell.trim()} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((cells, row) => (
                <tr key={row}>
                  {cells.map((cell, i) => (
                    <td key={i} className="border p-2 align-top">
                      <Inline text={cell.trim()} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (line.startsWith('- ')) {
      blocks.push(
        <ul key={key} className="list-disc ps-5 space-y-1">
          {takeWhile('- ').map((item, i) => (
            <li key={i}>
              <Inline text={item.slice(2)} />
            </li>
          ))}
        </ul>,
      );
    } else {
      at += 1;
      blocks.push(
        /^#+\s/.test(line) ? (
          <h3 key={key} className="font-bold text-lg mt-2">
            <Inline text={line.replace(/^#+\s+/, '')} />
          </h3>
        ) : (
          <p key={key}>
            <Inline text={line} />
          </p>
        ),
      );
    }
  }

  return <div className="flex flex-col gap-3">{blocks}</div>;
}
