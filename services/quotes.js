export async function* getQuotes() {
  const perPage = 1000;
  let page = 1;
  let pagesAmount = 1;
  let promises = new Set();

  let uri = `https://api.typegg.io/v1/quotes?perPage=${perPage}&status=any&page=${page++}`;
  let response = await fetch(uri)

  if (!response.ok) throw new Error(`Response status: ${response.status}`);

  let data = await response.json();

  pagesAmount = data.totalPages;

  while (page <= pagesAmount) {
    uri = `https://api.typegg.io/v1/quotes?perPage=${perPage}&status=any&page=${page++}`;
    let promise;

    promise = fetch(uri).then(async response => {
      if (!response.ok) {
        console.error(`Response status: ${response.status}`)
        return { promise, data: { quotes: [] } };
      }

      return { promise, data: await response.json() };
    }).catch(error => {
        console.error(error);
        return { promise, data: { quotes: [] } };
    });

    promises.add(promise);
  }

  yield data.quotes;

  while (promises.size) {
    const { promise, data } = await Promise.race(promises);
    promises.delete(promise);
    yield data.quotes
  }
}

