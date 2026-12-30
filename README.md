# AI in Swedish media

What Swedish newspapers and magazines write about artificial intelligence and
its risks, with a short summary of each piece in English and Swedish. Served
at [ai-media.skagedal.tech](https://ai-media.skagedal.tech).

## Data

[`data/articles.yaml`](data/articles.yaml) holds one entry per piece,
[`data/publications.yaml`](data/publications.yaml) the publications they
appeared in, and [`data/tags.yaml`](data/tags.yaml) the labels. A piece's
`people` are those it is about or mentions. All are exported from a private
collection I keep, which also holds things that stay there: my notes,
broadcasts and other sources, and the text of the pieces. Changes are made
there and exported again, so a pull request against the data here would be
overwritten; open an issue instead.

The titles are as published. The summaries are written for this collection.
The pieces themselves belong to their publishers; follow the links to read
them.

## The site

A Vite and React page, rendered ahead of time into `dist/index.html` (English)
and `dist/sv/index.html` (Swedish), then filtered in the browser. A first visit
from a browser that prefers Swedish goes to `/sv/`, and the language links
remember a choice.

```sh
pnpm install
pnpm dev      # the page, unrendered
pnpm build    # the site as it is deployed, in dist/
pnpm preview  # serve dist/
```

Every push to `main` builds the site and deploys it to GitHub Pages. A pull
request from a branch in this repository gets a preview at
`https://ai-media.skagedal.tech/pr/<number>/`, linked from its description.
Pages holds one site, so each deploy publishes `main` together with the
previews of all open pull requests; a closed one's is gone at the next deploy.
