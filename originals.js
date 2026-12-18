const articles = JSON.parse(document.querySelector('#articles').textContent);
  const timeline = document.querySelector('#timeline');
  const subjectList = document.querySelector('#subjects');
  const query = document.querySelector('#query');
  const order = document.querySelector('#order');
  const grid = document.querySelector('#grid');
  const dates = [...new Set(articles.map(article => article.post_date.slice(0, 7)))].sort().reverse();
  const years = [...new Set(dates.map(date => date.slice(0, 4)))];
  const subjects = [...new Set(articles.flatMap(article => article.tags))].sort();
  const monthName = new Intl.DateTimeFormat('en', { month: 'long', timeZone: 'UTC' });
  const articleDate = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });
  let period = '';

  function element(tag, value, className) {
    const node = document.createElement(tag);
    if (value) node.textContent = value;
    if (className) node.className = className;
    return node;
  }

  function dateButton(parent, value, label) {
    const button = element('button', label);
    button.type = 'button';
    button.dataset.period = value;
    button.dataset.label = label;
    parent.append(button);
  }

  dateButton(timeline, '', 'All dates');
  for (const year of years) {
    const branch = element('details');
    branch.open = year === years[0];
    branch.append(element('summary', year));
    const months = element('div', '', 'archive-months');
    dateButton(months, year, 'All of ' + year);
    for (const month of dates.filter(date => date.startsWith(year))) {
      dateButton(months, month, monthName.format(new Date(month + '-01T00:00:00Z')));
    }
    branch.append(months);
    timeline.append(branch);
  }

  const checks = new Map();
  const subjectCounts = new Map();
  for (const subject of subjects) {
    const label = element('label');
    const checkbox = element('input');
    checkbox.type = 'checkbox';
    checks.set(subject, checkbox);
    const count = element('span', '', 'archive-date-count subject-count');
    subjectCounts.set(subject, count);
    label.append(checkbox, element('span', subject), count);
    subjectList.append(label);
  }

  function articleCard(article) {
    const card = element('article', '', 'article-card');
    const url = article.path;
    if (article.cover_image) {
      const imageLink = element('a', '', 'article-image');
      imageLink.href = url;
      imageLink.tabIndex = -1;
      imageLink.setAttribute('aria-hidden', 'true');
      const image = element('img');
      image.src = article.cover_image;
      image.alt = '';
      image.loading = 'lazy';
      imageLink.append(image);
      card.append(imageLink);
    }
    const title = element('h3');
    const link = element('a', article.title);
    link.href = url;
    title.append(link);
    const time = element('time', articleDate.format(new Date(article.post_date)), 'date');
    time.dateTime = article.post_date;
    const tags = element('div', '', 'tags');
    for (const subject of article.tags) {
      const button = element('button', subject);
      button.type = 'button';
      button.setAttribute('aria-pressed', checks.get(subject).checked);
      button.addEventListener('click', () => {
        const checkbox = checks.get(subject);
        checkbox.checked = !checkbox.checked;
        render();
        checkbox.focus();
      });
      tags.append(button);
    }
    card.append(title, time, tags);
    return card;
  }

  function render() {
    const search = query.value.trim().toLowerCase();
    const selected = subjects.filter(subject => checks.get(subject).checked);
    const inScope = articles.filter(article =>
      article.post_date.startsWith(period) &&
      article.title.toLowerCase().includes(search)
    );
    for (const [subject, count] of subjectCounts) {
      count.textContent = inScope.filter(article => article.tags.includes(subject)).length;
    }
    const matches = inScope.filter(article =>
      !selected.length || selected.some(subject => article.tags.includes(subject))
    );
    matches.sort((first, second) => {
      if (order.value === 'title') return first.title.localeCompare(second.title);
      if (order.value === 'oldest') return first.post_date.localeCompare(second.post_date);
      return second.post_date.localeCompare(first.post_date);
    });
    for (const button of timeline.querySelectorAll('button')) {
      const active = button.dataset.period === period;
      button.setAttribute('aria-pressed', active);
      if (active) {
        document.querySelector('#period').textContent = button.dataset.label + (period.length === 7 ? ' ' + period.slice(0, 4) : '');
      }
    }
    document.querySelector('#count').textContent = matches.length + (matches.length === 1 ? ' article' : ' articles');
    grid.replaceChildren(...matches.map(articleCard));
    if (!matches.length) grid.append(element('p', 'No articles match these filters.'));
  }

  timeline.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    period = button.dataset.period;
    render();
  });
  subjectList.addEventListener('change', render);
  query.addEventListener('input', render);
  order.addEventListener('change', render);
  document.querySelector('#reset').addEventListener('click', () => {
    period = '';
    query.value = '';
    order.value = 'newest';
    for (const checkbox of checks.values()) checkbox.checked = false;
    render();
  });
  render();
