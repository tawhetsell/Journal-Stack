import { institutionPresets } from "@/lib/institutions";

// The guide pages listed in Settings, in order: the iPhone app's guides, in words
// for a browser and the desktop app. Each must stay true to what this app
// does, and the privacy page to what it sends and keeps.

export type GuideItem =
  | { kind: "text"; text: string }
  // The name of something in the app, with a sentence about it.
  | { kind: "fact"; name: string; about: string }
  | { kind: "link"; name: string; href: string }
  // A licence or notice, kept in its own lines.
  | { kind: "notice"; text: string };

export type GuidePart = { heading?: string; items: GuideItem[] };

export type Guide = {
  slug: string;
  title: string;
  // Guides proper come first; the others are listed under About.
  group: "guide" | "other";
  parts: GuidePart[];
};

const text = (value: string): GuideItem => ({ kind: "text", text: value });
const fact = (name: string, about: string): GuideItem => ({
  kind: "fact",
  name,
  about,
});

const flexokiLicence = `Copyright (c) 2023 Steph Ango

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.`;

export const guides: Guide[] = [
  {
    slug: "getting-started",
    title: "Getting started",
    group: "guide",
    parts: [
      {
        items: [
          text(
            "Journal Stack gathers new articles from the academic journals you follow, and helps you get to the full text.",
          ),
        ],
      },
      {
        heading: "First steps",
        items: [
          fact(
            "1. Look around",
            "You start out following 13 journals in public policy, political science and related fields, so there is something to read.",
          ),
          fact(
            "2. Make it yours",
            "In Journals, add your own with the form at the top. Unfollow or delete the ones you don't need from their More button.",
          ),
          fact(
            "3. Read",
            "In Articles, click an article's title to see its abstract and details.",
          ),
          fact(
            "4. Get the full text",
            "Use the buttons on an article to open the publisher's page or your library.",
          ),
        ],
      },
      {
        heading: "Getting new articles",
        items: [
          text(
            "Click Refresh followed journals in Articles to check every journal you follow. Journal Stack only checks when you ask it to, and it does not send notifications.",
          ),
        ],
      },
      {
        heading: "Appearance",
        items: [
          text(
            "The sun or moon at the top switches between light and dark. There are three sets of colours, each light and dark: under the gear button, or in the desktop app on a Mac, under Journal Stack > Settings in the menu bar.",
          ),
        ],
      },
    ],
  },
  {
    slug: "adding-journals",
    title: "Adding journals",
    group: "guide",
    parts: [
      {
        items: [
          text(
            "Open Journals and start typing the journal's title in the form at the top, then pick it from the list. The rest is filled in for you; then click Add journal.",
          ),
          text(
            "If it isn't listed, click Find this journal to search more widely. You can also fill in the form yourself, as below.",
          ),
        ],
      },
      {
        heading: "Two sources",
        items: [
          fact(
            "Crossref (by ISSN)",
            "Works for most academic journals. Type the journal's ISSN, a number like 1540-6210 that is usually on its website. Each check gets the 15 newest articles.",
          ),
          fact(
            "RSS feed",
            "Paste the feed's address from the journal's website. Each check reads the first 18 entries.",
          ),
        ],
      },
      {
        heading: "Filling in the rest",
        items: [
          text(
            "Click Look up journal details to check the ISSN or feed address. It fills in what it can find, such as the publisher, homepage and ISSNs.",
          ),
        ],
      },
      {
        heading: "After you add one",
        items: [
          text(
            "Choose Refresh source from the journal's More button to fetch its articles, or refresh every journal from Articles. The journal's card says how it went. If something is wrong, choose Edit and check the ISSN or feed address.",
          ),
        ],
      },
      {
        heading: "The More button",
        items: [
          fact(
            "Follow, Unfollow",
            "Unfollowing takes a journal out of Articles and stops checking it. Its articles come back if you follow it again.",
          ),
          fact("Refresh source", "Checks just this journal."),
          fact("Edit", "Changes its title, source or details."),
          fact(
            "Delete",
            "Removes the journal and all its articles, including any you saved.",
          ),
        ],
      },
    ],
  },
  {
    slug: "reading-and-sorting",
    title: "Reading and sorting",
    group: "guide",
    parts: [
      {
        items: [
          text(
            "Articles lists what is new in the journals you follow. Two switches at the top change how.",
          ),
        ],
      },
      {
        heading: "Layout",
        items: [
          fact(
            "Articles",
            "One list from all your journals. Click Show more at the bottom for older ones.",
          ),
          fact(
            "Journals",
            "One card for each journal. Click it to see its articles.",
          ),
        ],
      },
      {
        heading: "Order",
        items: [
          fact(
            "Recent",
            "Newest first. An article with no date is placed by when the app first found it.",
          ),
          fact("Unread", "The ones you haven't opened come first, then the rest."),
          text(
            "An article counts as read once you open its page or one of its links. Its title then turns grey.",
          ),
        ],
      },
      {
        heading: "What you may see",
        items: [
          fact(
            "Open access",
            "OpenAlex, a free index of research, lists a free copy of this article.",
          ),
          fact(
            "No abstract stored yet",
            "The publisher has not shared the abstract. The publisher's page may have it.",
          ),
        ],
      },
    ],
  },
  {
    slug: "searching-older-articles",
    title: "Searching older articles",
    group: "guide",
    parts: [
      {
        items: [
          text(
            "Articles starts with what was new when you followed a journal. Search finds the older ones.",
          ),
          text(
            "Type a topic, a title or an author, then click Search. It finds articles with all your words in the title, authors or year, newest first. Show more at the bottom gets the next 20. Click Clear when you are done.",
          ),
        ],
      },
      {
        heading: "Which journals",
        items: [
          text(
            "It searches all the journals you follow. To search just one, pick it from the menu beside the search box.",
          ),
          text(
            "A journal needs an ISSN to be searched. One you added by its RSS feed can be given an ISSN: choose Edit from its More button in Journals.",
          ),
        ],
      },
      {
        heading: "Keeping what you find",
        items: [
          text(
            "Click Save to keep an article in Saved. The others are cleared after a day, and are not added to Articles.",
          ),
        ],
      },
      {
        heading: "Good to know",
        items: [
          text(
            "Search needs a connection. Many older articles have no abstract.",
          ),
        ],
      },
    ],
  },
  {
    slug: "saving-articles",
    title: "Saving articles",
    group: "guide",
    parts: [
      {
        items: [
          text(
            "Click Save on an article to keep it in Saved. The button is at the top right of every article in a list, and on the article's own page.",
          ),
          text(
            "Click it again, where it now reads Saved, to take the article off the list.",
          ),
        ],
      },
      {
        heading: "Order",
        items: [
          fact("Recently Saved", "The article you saved last comes first."),
          fact("Unread First", "The ones you haven't opened come first."),
        ],
      },
      {
        heading: "Good to know",
        items: [
          text(
            "Saving keeps the title, authors, abstract and links, which you can read without a connection. It does not download the full text.",
          ),
          text(
            "Your saved articles are on this computer only. Deleting a journal removes its saved articles too.",
          ),
        ],
      },
    ],
  },
  {
    slug: "opening-full-text",
    title: "Opening full text",
    group: "guide",
    parts: [
      {
        items: [
          text(
            "Journal Stack does not hold the full text. Each article has buttons that open it in your web browser.",
          ),
        ],
      },
      {
        heading: "The two buttons",
        items: [
          fact(
            "Open journal link",
            "Goes to the article on the publisher's site. Some articles are free there and others need a subscription.",
          ),
          fact(
            "Open via Institution",
            "Sends the article's details to your library, which looks for a copy you can read.",
          ),
        ],
      },
      {
        heading: "Setting up your library",
        items: [
          text(
            `The first time you click Open via Institution, the app asks for your library. Pick it from the list of ${institutionPresets.length} universities, all in the United States.`,
          ),
          text(
            "If yours isn't there, choose My library isn't listed and paste its link-resolver address. Search your library's website for \"link resolver\" or \"OpenURL\", or ask a librarian.",
          ),
          text(
            "If you have no library, choose I don't have an institution and the button goes away. You can change your answer later in Settings.",
          ),
        ],
      },
      {
        heading: "Signing in",
        items: [
          text(
            "If your library asks you to sign in, you do that on its own site in your browser. The app never sees your password.",
          ),
          text("What you can read depends on what your library subscribes to."),
        ],
      },
    ],
  },
  {
    slug: "about",
    title: "About",
    group: "other",
    parts: [
      {
        items: [
          text(
            "Hi, I'm Travis. I'm a professor of public policy, and I develop apps as a hobby.",
          ),
          text(
            "I use Journal Stack to keep up to date on the latest publications from the journals I follow. I hope it helps you do the same.",
          ),
          text("No ads, no account, no data collected by me."),
          text("Developed with the help of Claude Code, by Anthropic."),
        ],
      },
      {
        items: [
          {
            kind: "link",
            name: "Journal Stack on GitHub",
            href: "https://github.com/tawhetsell/Journal-Stack",
          },
        ],
      },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy",
    group: "other",
    parts: [
      {
        items: [
          text(
            "Journal Stack has no account, no advertising and no analytics. Nothing is sent to the app's maker.",
          ),
        ],
      },
      {
        heading: "What stays on this computer",
        items: [
          text(
            "Your journals and their articles, what you saved, which articles you have read, which links you opened and your institution are kept in a database file on this computer. Your theme is kept in your browser, or by the desktop app.",
          ),
        ],
      },
      {
        heading: "What is sent, and to whom",
        items: [
          fact(
            "Crossref (api.crossref.org)",
            "The ISSNs of your journals, to list their new articles and look up a journal's details. When you use Search, the words you type.",
          ),
          fact(
            "OpenAlex (api.openalex.org)",
            "The DOIs of articles, to learn which are open access and fill in missing abstracts. When you add a journal, the title you type, to find it.",
          ),
          fact("RSS feeds you add", "Each feed is fetched from the address you gave."),
          fact(
            "Links you open",
            "Your browser goes to the publisher's page, or to your library with the article's details: its DOI, title, journal, ISSN and date.",
          ),
        ],
      },
      {
        items: [
          text(
            "Each of these services sees your computer's internet address, as any website does, and handles it under its own privacy policy. The app tells them a generic name for itself and nothing that identifies you, unless you give OpenAlex your email address yourself (the OPENALEX_MAILTO setting, empty to begin with).",
          ),
        ],
      },
    ],
  },
  {
    slug: "acknowledgements",
    title: "Acknowledgements",
    group: "other",
    parts: [
      { items: [text("Journal Stack is copyright © 2026 Travis A. Whetsell.")] },
      {
        heading: "Article data",
        items: [
          text(
            "Article data comes from Crossref, from OpenAlex, and from the feeds of the journals you add. Abstracts belong to their authors or publishers.",
          ),
          text(
            "Journal Stack is independent. It is not affiliated with or endorsed by Crossref, OpenAlex, or any journal, publisher, university or library named in it.",
          ),
        ],
      },
      {
        heading: "Colours",
        items: [
          text(
            "The Modus colours are by Protesilaos Stavrou. The Flexoki colours are by Steph Ango, under the MIT License:",
          ),
          { kind: "notice", text: flexokiLicence },
        ],
      },
      {
        heading: "Open-source software",
        items: [
          text(
            "Journal Stack is built with open-source software, including Next.js, React, Prisma, Tailwind CSS, rss-parser and Tauri. Each package's licence comes with it.",
          ),
        ],
      },
    ],
  },
];

export function findGuide(slug: string) {
  return guides.find((guide) => guide.slug === slug);
}
