import Chart from "chart.js/auto";
import noUiSlider from "nouislider";
import { getQuotes } from "../services/quotes.js";
import { cacheSet, cacheGet } from "../services/database.js";


export default async function quotesPlot() {
  const color_background = getComputedStyle(document.body).getPropertyValue('--background').trim();
  const color_front = getComputedStyle(document.body).getPropertyValue('--front-color').trim();
  const color_red_dot = "#ff0000"
  const color_blue_dot = "#0000ff"

  const data = {
    datasets: [
      {
        label: 'Ranked',
        data: [],
        borderColor: color_red_dot,
        backgroundColor: color_red_dot + '80',
        pointRadius: .8,
        pointHoverRadius: 1,
      },
      {
        label: 'Unranked',
        data: [],
        borderColor: color_blue_dot,
        backgroundColor: color_blue_dot + '80',
        pointRadius: .8,
        pointHoverRadius: 1,
      }
    ]
  };

  const config = {
    type: 'scatter',
    data: data,
    options: {
      responsive: true,
      animation: false,
      onClick: (event, _, chart) => {
        const points = chart.getElementsAtEventForMode(event, 'nearest', { intersect: true }, true);
        if (!points.length) return;

        const { datasetIndex, index } = points[0];
        const quote = chart.data.datasets[datasetIndex].data[index]._quote;

        window.open(`https://www.typegg.io/solo/${quote.quoteId}`);
      },
      scales: {
        x: {
          title: {
            display: true,
            text: "Quote length (in characters)",
            color: color_front
          }
        },
        y: {
          title: {
            display: true,
            text: "Quote difficulty",
            color: color_front
          }
        }
      },
      plugins: {
        tooltip: {
          mode: 'nearest',
          intersect: true,
          callbacks: {
            title: (items) => {
              const max_display_length = 50;
              return items[0].raw._quote.text.slice(0, max_display_length) + ((items[0].raw._quote.text.length > max_display_length) ? '...': '');
            },
            label: (context) => {
              return [`Difficulty: ${context.raw.y}`, `Length: ${context.raw.x}`];
            }
          }
        },
        legend: {
          position: 'top',
        },
        title: {
          display: true,
          text: 'Quote difficulty by length'
        }
      }
    },
  };

  Chart.defaults.color = color_front;
  Chart.defaults.borderColor = color_front + '33';
  Chart.defaults.backgroundColor = color_background;

  const chart = new Chart(document.getElementById("scatter"), config);
  let datapointsRanked = [];
  let datapointsUnranked = [];

  async function getData(){
    datapointsRanked = await cacheGet('datapointsRanked');
    datapointsUnranked = await cacheGet('datapointsUnranked');

    if (!datapointsRanked && !datapointsUnranked) {
      datapointsRanked = [];
      datapointsUnranked = [];

      for await (const quotes of getQuotes()) {
        datapointsRanked = [...datapointsRanked, ...quotes.filter(quote => quote.ranked).map(quote => ({x: quote.text.length, y: quote.difficulty, _quote: quote}))];
        datapointsUnranked = [...datapointsUnranked, ...quotes.filter(quote => !quote.ranked).map(quote => ({x: quote.text.length, y: quote.difficulty, _quote: quote}))];

        chart.data.datasets[0].data.push(...quotes.filter(quote => quote.ranked).map(quote => ({x: quote.text.length, y: quote.difficulty, _quote: quote})));
        chart.data.datasets[1].data.push(...quotes.filter(quote => !quote.ranked).map(quote => ({x: quote.text.length, y: quote.difficulty, _quote: quote})));

        chart.update();
      }

      await cacheSet('datapointsRanked', datapointsRanked);
      await cacheSet('datapointsUnranked', datapointsUnranked);
    } else {
        chart.data.datasets[0].data.push(datapointsRanked);
        chart.data.datasets[1].data.push(datapointsUnranked);

        chart.update();
    }

    document.getElementById("remainingQuotes").innerText = `Quotes amount: ${chart.data.datasets[0].data.length + chart.data.datasets[1].data.length}`;
  }

  await getData();

  function applyFilter(...pointsFilters){
    const pointsFilter = point => pointsFilters.every(filter => filter(point));

    chart.data.datasets[0].data = datapointsRanked.filter(pointsFilter);
    chart.data.datasets[1].data = datapointsUnranked.filter(pointsFilter);

    document.getElementById("remainingQuotes").innerText = `Quotes amount: ${chart.data.datasets[0].data.length + chart.data.datasets[1].data.length}`;

    chart.update();
  }

  const usersSliderElement = document.getElementById("usersSlider");

  const maxUsers = Math.max(datapointsRanked.reduce((maximum, current) => Math.max(maximum, current._quote.uniqueUsers), 0), datapointsUnranked.reduce((maximum, current) => Math.max(maximum, current._quote.uniqueUsers), 0));

  const usersSlider = noUiSlider.create(usersSliderElement, {
    start: [0, maxUsers],
    connect: true,
    range: {
      'min': 0,
      'max': maxUsers
    }
  });

  document.getElementById("usersSliderRange").innerText = `Users: ${0}-${maxUsers}`;

  applyFilter(
    (point) => point._quote.language == "English",
    (point) => {
      const [minUsers, maxUsers] = usersSlider.get(true);
      return minUsers <= point._quote.uniqueUsers <= maxUsers;
    }
  );

  usersSlider.on('change', (values) => {
    const [minUsers, maxUsers] = values.map(Number);
    document.getElementById("usersSliderRange").innerText = `Users: ${minUsers}-${maxUsers}`;

    applyFilter(
      (point) => point._quote.language == "English",
      (point) => {
        return minUsers <= point._quote.uniqueUsers && point._quote.uniqueUsers <= maxUsers;
      }
    );
  });
}

// object example:
// {
//     "quoteId": "mplvmet_4764",
//     "source": {
//         "sourceId": "87up1jwtitc3j5x",
//         "title": "El Túnel",
//         "author": "Ernesto Sábato",
//         "type": "Book",
//         "thumbnailUrl": "https://api.typegg.io/api/files/sources/87up1jwtitc3j5x/el_tunel_ernesto_sabato_rbu1ci5g52.webp",
//         "publicationYear": 1948
//     },
//     "entryId": 4,
//     "text": "Miraba por la ventanilla, mientras el tren corría hacia Buenos Aires. Pasamos cerca de un rancho; una mujer, debajo del alero, miró el tren. Se me ocurrió un pensamiento estúpido: \"A esta mujer la veo por primera y última vez. No la volveré a ver en mi vida.\" Mi pensamiento flotaba como un corcho en un río desconocido. Siguió por un momento flotando cerca de esa mujer bajo el alero. ¿Qué me importaba esa mujer? Pero no podía dejar de pensar que había existido un instante para mí y que nunca más volvería a existir; desde mi punto de vista era como si ya se hubiera muerto: un pequeño retraso del tren, un llamado desde el interior del rancho, y esa mujer no habría existido nunca en mi vida.",
//     "tags": [
//         "Philosophy",
//         "Mental Health"
//     ],
//     "language": "Spanish",
//     "likes": 0,
//     "races": 0,
//     "attempts": 0,
//     "uniqueUsers": 0,
//     "playTime": 0,
//     "explicit": false,
//     "difficulty": 5.792019454662839,
//     "complexity": 4.661904122107332,
//     "length": 696,
//     "submittedBy": "yyb9ei66tnn1950",
//     "submittedByUsername": "Aleyhh",
//     "ranked": true,
//     "created": "2026-12-23T15:18:01.792Z",
//     "formatting": {
//         "indent": [
//             0
//         ]
//     },
//     "leaderboard": []
// }
