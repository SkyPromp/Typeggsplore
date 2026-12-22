export async function* getQuotes() {
  const perPage = 1000;
  let page = 1;
  let pagesAmount = 1;

  while (page <= pagesAmount) {
    let uri = `https://api.typegg.io/v1/quotes?perPage=${perPage}&status=any&page=${page}`;

    let response = await fetch(uri);

    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }

    const data = await response.json();

    pagesAmount = data.totalPages;
    page++;
    yield data.quotes
  }
}
