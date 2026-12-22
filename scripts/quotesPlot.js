import Chart from "chart.js/auto";
import { getQuotes } from "../services/quotes.js";


export default async function quotesPlot() {
  const color_background = getComputedStyle(document.body).getPropertyValue('--background').trim();
  const color_front = getComputedStyle(document.body).getPropertyValue('--front-color').trim();
  const color_red_dot = "#ff0000"
  const color_blue_dot = "#0000ff"

  // const quotesGenerator = getQuotes();
  //
  // let quotes;
  // while (!(quotes = await quotesGenerator.next()).done) {
  //   console.log("Quotes")
  //   console.log(quotes)
  // }
  //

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
      onClick: (event, elements, chart) => {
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

  const quotesGenerator = getQuotes();

  let quotes;
  while (!(quotes = await quotesGenerator.next()).done) {
    chart.data.datasets[0].data.push(...quotes.value.filter(quote => quote.ranked).map(quote => ({x: quote.text.length, y: quote.difficulty, _quote: quote})));
    chart.data.datasets[1].data.push(...quotes.value.filter(quote => !quote.ranked).map(quote => ({x: quote.text.length, y: quote.difficulty, _quote: quote})));

    chart.update();
  }
}
