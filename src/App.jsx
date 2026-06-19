import { useEffect, useMemo, useState } from 'react';
import { searchBooks } from './lib/bookSearchApi';

const STORAGE_KEY = 'reading-community-books';

const SAMPLE_BOOKS = [
  {
    id: crypto.randomUUID(),
    title: '아몬드',
    author: '손원평',
    status: 'reading',
    progress: 35,
  },
  {
    id: crypto.randomUUID(),
    title: '불편한 편의점',
    author: '김호연',
    status: 'completed',
    progress: 100,
  },
  {
    id: crypto.randomUUID(),
    title: '모모',
    author: '미하엘 엔데',
    status: 'reading',
    progress: 62,
  },
  {
    id: crypto.randomUUID(),
    title: '작별하지 않는다',
    author: '한강',
    status: 'completed',
    progress: 100,
  },
  {
    id: crypto.randomUUID(),
    title: '세계를 건너 너에게 갈게',
    author: '이꽃님',
    status: 'reading',
    progress: 18,
  },
];

function loadBooks() {
  if (typeof window === 'undefined') {
    return SAMPLE_BOOKS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return SAMPLE_BOOKS;
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return SAMPLE_BOOKS;
    }

    return parsed.map((book) => ({
      ...book,
      progress: Number(book.progress) || 0,
      status: book.status === 'completed' ? 'completed' : 'reading',
    }));
  } catch {
    return SAMPLE_BOOKS;
  }
}

export default function App() {
  const [books, setBooks] = useState(loadBooks);
  const [localSearch, setLocalSearch] = useState('');
  const [form, setForm] = useState({
    title: '',
    author: '',
    status: 'reading',
    progress: 0,
  });
  const [bookSearchTerm, setBookSearchTerm] = useState('');
  const [bookSearchInput, setBookSearchInput] = useState('');
  const [bookSearchResults, setBookSearchResults] = useState([]);
  const [bookSearchStatus, setBookSearchStatus] = useState('idle');
  const [bookSearchError, setBookSearchError] = useState('');

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
  }, [books]);

  const filteredBooks = useMemo(() => {
    const query = localSearch.trim().toLowerCase();

    if (!query) {
      return books;
    }

    return books.filter((book) => {
      return `${book.title} ${book.author}`.toLowerCase().includes(query);
    });
  }, [books, localSearch]);

  const readingBooks = filteredBooks.filter((book) => book.status !== 'completed');
  const completedBooks = filteredBooks.filter((book) => book.status === 'completed');

  async function handleBookSearch(event) {
    event.preventDefault();

    const query = bookSearchInput.trim();
    if (!query) {
      setBookSearchTerm('');
      setBookSearchResults([]);
      setBookSearchError('');
      setBookSearchStatus('idle');
      return;
    }

    setBookSearchTerm(query);
    setBookSearchStatus('loading');
    setBookSearchError('');

    try {
      const results = await searchBooks(query);
      setBookSearchResults(results);
      setBookSearchStatus('success');
    } catch (error) {
      setBookSearchResults([]);
      setBookSearchStatus('error');
      setBookSearchError(error instanceof Error ? error.message : '도서 검색 중 오류가 발생했습니다.');
    }
  }

  function addSearchBookToShelf(book) {
    setBooks((current) => {
      const exists = current.some((item) => item.title === book.title && item.author === book.author);
      if (exists) {
        return current;
      }

      return [
        {
          id: crypto.randomUUID(),
          title: book.title,
          author: book.author,
          status: 'reading',
          progress: 0,
        },
        ...current,
      ];
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    const title = form.title.trim();
    const author = form.author.trim();
    if (!title || !author) {
      return;
    }

    const normalizedProgress =
      form.status === 'completed' ? 100 : Math.max(0, Math.min(99, Number(form.progress) || 0));

    const newBook = {
      id: crypto.randomUUID(),
      title,
      author,
      status: form.status === 'completed' ? 'completed' : 'reading',
      progress: normalizedProgress,
    };

    setBooks((current) => [newBook, ...current]);
    setForm({
      title: '',
      author: '',
      status: 'reading',
      progress: 0,
    });
  }

  function updateProgress(id, nextProgress) {
    const progress = Math.max(0, Math.min(100, Number(nextProgress) || 0));

    setBooks((current) =>
      current.map((book) => {
        if (book.id !== id) {
          return book;
        }

        return {
          ...book,
          progress,
          status: progress >= 100 ? 'completed' : 'reading',
        };
      }),
    );
  }

  function removeBook(id) {
    setBooks((current) => current.filter((book) => book.id !== id));
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">독서 공유 및 기록</p>
        <h1>독서 커뮤니티</h1>
        <p className="hero-copy">
          읽는 중인 책과 완독한 책을 한 화면에서 관리하고, Open Library에서 책을 찾아 서재에
          바로 담을 수 있습니다.
        </p>
      </section>

      <section className="toolbar card">
        <label className="search-field">
          <span>내 서재 검색</span>
          <input
            type="search"
            value={localSearch}
            onChange={(event) => setLocalSearch(event.target.value)}
            placeholder="예: 한강, 아몬드"
          />
        </label>
      </section>

      <section className="card search-card">
        <div className="section-head">
          <h2>도서 검색</h2>
          <span>Open Library</span>
        </div>
        <form className="book-search-form" onSubmit={handleBookSearch}>
          <label className="search-field">
            <span>검색어</span>
            <input
              type="search"
              value={bookSearchInput}
              onChange={(event) => setBookSearchInput(event.target.value)}
              placeholder="책 제목이나 저자 입력"
            />
          </label>
          <button className="primary-button" type="submit">
            검색
          </button>
        </form>

        <div className="search-status" aria-live="polite">
          {bookSearchStatus === 'loading' && <p className="status-message">검색 중...</p>}
          {bookSearchStatus === 'error' && <p className="status-message error">{bookSearchError}</p>}
          {bookSearchStatus === 'success' && bookSearchTerm && bookSearchResults.length === 0 && (
            <p className="status-message">검색 결과가 없습니다.</p>
          )}
          {bookSearchStatus === 'idle' && <p className="status-message">검색어를 입력한 뒤 검색해 주세요.</p>}
        </div>

        {bookSearchResults.length > 0 && (
          <div className="search-results">
            {bookSearchResults.map((book) => (
              <article className="search-result-card" key={book.id}>
                {book.coverId ? (
                  <img
                    className="search-cover"
                    src={`https://covers.openlibrary.org/b/id/${book.coverId}-M.jpg`}
                    alt={`${book.title} 표지`}
                    loading="lazy"
                  />
                ) : (
                  <div className="search-cover placeholder" aria-hidden="true">
                    표지 없음
                  </div>
                )}
                <div className="search-result-body">
                  <h3>{book.title}</h3>
                  <p>저자: {book.author}</p>
                  <p>첫 출간 연도: {book.firstYear ?? '정보 없음'}</p>
                  <p>ISBN: {book.isbn || '정보 없음'}</p>
                  <button className="primary-button secondary" type="button" onClick={() => addSearchBookToShelf(book)}>
                    내 서재에 추가
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="grid">
        <form className="card form-card" onSubmit={handleSubmit}>
          <h2>책 직접 추가</h2>
          <div className="form-grid">
            <label>
              <span>책 제목</span>
              <input
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="책 제목"
                required
              />
            </label>
            <label>
              <span>저자</span>
              <input
                value={form.author}
                onChange={(event) => setForm((current) => ({ ...current, author: event.target.value }))}
                placeholder="저자"
                required
              />
            </label>
            <label>
              <span>상태</span>
              <select
                value={form.status}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    status: event.target.value,
                    progress: event.target.value === 'completed' ? 100 : current.progress,
                  }))
                }
              >
                <option value="reading">읽는 중</option>
                <option value="completed">완독</option>
              </select>
            </label>
            <label>
              <span>진행률 {form.status === 'completed' ? '(100%)' : `(${form.progress}%)`}</span>
              <input
                type="range"
                min="0"
                max="100"
                value={form.status === 'completed' ? 100 : form.progress}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    progress: Number(event.target.value),
                    status: Number(event.target.value) >= 100 ? 'completed' : current.status,
                  }))
                }
                disabled={form.status === 'completed'}
              />
            </label>
          </div>
          <button className="primary-button" type="submit">
            책 추가
          </button>
        </form>

        <div className="stack">
          <section className="card">
            <div className="section-head">
              <h2>읽는 중 책 목록</h2>
              <span>{readingBooks.length}권</span>
            </div>
            <BookList
              books={readingBooks}
              emptyText="읽는 중인 책이 없습니다."
              onProgressChange={updateProgress}
              onRemove={removeBook}
            />
          </section>

          <section className="card">
            <div className="section-head">
              <h2>완독 책 목록</h2>
              <span>{completedBooks.length}권</span>
            </div>
            <BookList
              books={completedBooks}
              emptyText="완독한 책이 없습니다."
              onProgressChange={updateProgress}
              onRemove={removeBook}
            />
          </section>
        </div>
      </section>
    </main>
  );
}

function BookList({ books, emptyText, onProgressChange, onRemove }) {
  if (books.length === 0) {
    return <p className="empty-state">{emptyText}</p>;
  }

  return (
    <div className="book-list">
      {books.map((book) => (
        <article className="book-card" key={book.id}>
          <div className="book-meta">
            <div>
              <h3>{book.title}</h3>
              <p>{book.author}</p>
            </div>
            <button className="ghost-button" type="button" onClick={() => onRemove(book.id)}>
              삭제
            </button>
          </div>

          <div className="progress-row">
            <div className="progress-label">
              <span>진행률</span>
              <strong>{book.progress}%</strong>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={book.progress}
              onChange={(event) => onProgressChange(book.id, event.target.value)}
            />
          </div>

          <div className="progress-bar" aria-hidden="true">
            <span style={{ width: `${book.progress}%` }} />
          </div>
        </article>
      ))}
    </div>
  );
}
