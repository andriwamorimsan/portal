import Image from "next/image";

const username = "andriwamorimsan";

const shelves = [
  { id: "already-read", label: "já li", empty: "Ainda não há livros nesta estante." },
  { id: "want-to-read", label: "quero ler", empty: "Nenhum livro marcado para ler." },
  { id: "stopped-reading", label: "parei de ler", empty: "Nenhum livro nesta estante." },
] as const;

type ShelfId = (typeof shelves)[number]["id"];

type OpenLibraryEntry = {
  work: {
    key: string;
    title: string;
    author_names?: string[];
    cover_id?: number;
  };
};

type OpenLibraryResponse = {
  numFound: number;
  reading_log_entries: OpenLibraryEntry[];
};

type Book = {
  key: string;
  title: string;
  authors: string[];
  coverId: number | null;
};

async function getBooks(shelf: ShelfId): Promise<Book[]> {
  const response = await fetch(
    `https://openlibrary.org/people/${username}/books/${shelf}.json?limit=100`,
  );

  if (!response.ok) {
    throw new Error(`Open Library returned ${response.status} for ${shelf}`);
  }

  const data = (await response.json()) as OpenLibraryResponse;

  return data.reading_log_entries.map(({ work }) => ({
    key: work.key,
    title: work.title,
    authors: work.author_names ?? [],
    coverId: work.cover_id ?? null,
  }));
}

export default async function BooksSection() {
  const results = await Promise.all(
    shelves.map(async (shelf) => {
      try {
        return { shelf, books: await getBooks(shelf.id), failed: false };
      } catch {
        return { shelf, books: [], failed: true };
      }
    }),
  );

  return (
    <section aria-labelledby="books-title" className="content-section books-section" id="livros">
      <div className="section-heading">
        <span className="section-kicker">03 / leitura</span>
        <h2 id="books-title">meus livros</h2>
        <p>Minha estante no Open Library.</p>
      </div>

      {results.map(({ shelf, books, failed }) => (
        <section aria-labelledby={`books-${shelf.id}`} className="books-shelf" key={shelf.id}>
          <h3 id={`books-${shelf.id}`}>
            {shelf.label}
            {!failed && <span className="books-shelf__count">{books.length}</span>}
          </h3>

          {failed ? (
            <p className="books-shelf__empty">Não consegui carregar esta estante agora.</p>
          ) : books.length ? (
            <ul aria-label={`Livros: ${shelf.label}`} className="books-gallery">
              {books.map((book) => (
                <li key={book.key}>
                  <a
                    aria-label={`Ver ${book.title} no Open Library`}
                    className="books-gallery__book-link"
                    href={`https://openlibrary.org${book.key}`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {book.coverId ? (
                      <Image
                        alt={`Capa de ${book.title}${book.authors.length ? `, por ${book.authors.join(", ")}` : ""}`}
                        className="books-gallery__cover"
                        height={300}
                        sizes="(max-width: 600px) 86px, 110px"
                        src={`https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg`}
                        width={200}
                      />
                    ) : (
                      <span className="books-gallery__cover books-gallery__cover--missing">
                        {book.title}
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="books-shelf__empty">{shelf.empty}</p>
          )}
        </section>
      ))}
    </section>
  );
}
