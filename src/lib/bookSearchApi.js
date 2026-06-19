export async function searchBooks(query) {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [];
  }

  const response = await fetch(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(normalizedQuery)}&limit=10`,
  );

  if (!response.ok) {
    throw new Error('도서 검색에 실패했습니다. 잠시 후 다시 시도해 주세요.');
  }

  const data = await response.json();
  const docs = Array.isArray(data?.docs) ? data.docs : [];

  return docs
    .map((item) => {
      const title = item.title?.trim();
      const author = Array.isArray(item.author_name) ? item.author_name[0] : '';

      if (!title || !author) {
        return null;
      }

      return {
        id: item.key || `${title}-${author}`,
        title,
        author,
        firstYear:
          Array.isArray(item.publish_year) && item.publish_year.length > 0
            ? Math.min(...item.publish_year)
            : null,
        isbn: Array.isArray(item.isbn) && item.isbn.length > 0 ? item.isbn[0] : '',
        coverId: item.cover_i ?? null,
      };
    })
    .filter(Boolean);
}
