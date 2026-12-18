import { addLoadingScreen, escapeHtml, readLoadingRequest } from './loading-screen.js'

const eventName = /\b(?:nam(?:e|ed)|called)\s*[:=]?\s*(?:"([^"\r\n]{1,100})"|'([^'\r\n]{1,100})'|([^,;\r\n]{1,100}?))(?=\s*(?:[,;]|$)|\s+(?:timings?|time|dates?|venue|from|today|tomorrow|on|at|with|add|include|using)\b)/i
const eventWindow = /\b(?:(?:timings?|time)\s*[:=]?\s*|from\s+)?(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\s*(?:[-–—]|to)\s*(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\b/i
const eventDay = /\b(today|tomorrow)\b/i
const eventDate = /\b(?:(?:dates?|on)\s*:?\s*)?([1-9]|[12]\d|3[01])(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december|decmeber)(?:[,\s]+(\d{4}))?\b/i
const eventVenue = /^\s*[,–-]?\s*(?:(?:at|venue)\s*:?\s+)?([\p{L}\p{N}][\p{L}\p{N} .&'-]{0,78}?\b(?:university|univeristy|college|campus|centre|center|hall))\b/iu
const siteName = /\b(?:web\s*site|web\s*page|site|landing page)\s+for\s+(.{1,100}?)\s*[,–-]?\s*$/i
const capitalize = value => value.charAt(0).toUpperCase() + value.slice(1).toLowerCase()

const formatTime = (hour, minutes, period) => Number(hour) + (minutes ? ':' + minutes : '') + ' ' + period.toUpperCase()

export function readEventDetails(prompt) {
  const { loader, remaining: request } = readLoadingRequest(prompt)
  const name = request.match(eventName)
  const eventRequest = name ? request.replace(name[0], ' ') : request
  const window = eventRequest.match(eventWindow)
  const day = eventRequest.match(eventDay)
  if (name && window && day) {
    const [, startHour, startMinute, startPeriod, endHour, endMinute, endPeriod] = window
    const time = formatTime(startHour, startMinute, startPeriod) + ' – ' + formatTime(endHour, endMinute, endPeriod)
    const remaining = eventRequest.replace(window[0], ' ').replace(day[0], ' ')
    return { name: (name[1] || name[2] || name[3]).trim(), time, day: capitalize(day[0]), remaining, loader: Boolean(loader) }
  }

  const date = eventRequest.match(eventDate)
  if (!date) return null
  const venue = eventRequest.slice(date.index + date[0].length).match(eventVenue)
  const impliedName = eventRequest.slice(0, date.index).match(siteName)
  const brand = name ? name[1] || name[2] || name[3] : impliedName?.[1]
  if (!brand || (!venue && !/\b(?:avinya|event|hackathon|festival|fest)\b/i.test(request))) return null
  const month = date[2].replace(/decmeber/i, 'december')
  const location = venue?.[1].replace(/univeristy/gi, 'University').replace(/\b[\p{L}]+\b/gu, capitalize)
  const withoutDate = eventRequest.replace(date[0] + (venue?.[0] || ''), ' ')
  const remaining = impliedName ? withoutDate.replace(impliedName[1], '') : withoutDate
  return {
    name: brand.trim(),
    day: [date[1], capitalize(month), date[3]].filter(Boolean).join(' '),
    venue: location,
    remaining,
    loader: Boolean(loader)
  }
}

export function personalizeEvent(html, details, hackathon) {
  const name = escapeHtml(details.name)
  const { day, time, venue } = details
  const label = hackathon ? 'Hackathon' : 'Campus event'
  const information = [day, time, venue].filter(Boolean).map(escapeHtml).join('<br>')
  const schedule = JSON.stringify([[[time || day, label, time ? day : venue || 'Times to be announced']]])
    .replaceAll('<', '\\u003c')
  const page = html
    .replace('After Class — Campus Fest', () => name + ' — ' + label)
    .replace('<a class="logo" href="#">AFTER<br>CLASS.</a>', () => '<a class="logo" href="#">' + name + '</a>')
    .replace('<h1>AFTER<br>CLASS.</h1>', () => '<h1 style="font-size:clamp(2.65rem,7vw,7rem);overflow-wrap:anywhere">' + name + '</h1>')
    .replace('AFTER CLASS / 27', () => name)
    .replace('Student-led campus festival', label)
    .replace('Build something, get on stage, or stay for the final set. Two days of ideas and noise.',
      hackathon ? 'Bring an idea, build with your team, and share what you make.' : 'Explore the tracks, check the schedule, and save your pass.')
    .replace('17–18 APRIL 2027<br>Student Centre, Main Campus', () => information)
    .replace('AFTER CLASS · Student Centre, Main Campus', () => name)
    .replace("'after-class-pass'", "'sable-event-pass:' + document.title")
    .replace('>Day 1<', () => '>' + escapeHtml(day) + '<')
    .replace(/<button type="button" data-day="1"[^>]*>Day 2<\/button>/, '')
    .replace(/const days = \[[\s\S]*?\n\];/, () => 'const days = ' + schedule + ';')
  return details.loader ? addLoadingScreen(page, details.name) : page
}
