import { StrictMode } from 'react';
import { render, screen, act } from '@testing-library/react';
import App from './App';

// The map downloads its outline from the web, so only check what it is given
jest.mock('../components/Map', () => (props) => (
  <div data-testid="map">{`${props.long},${props.lat}`}</div>
));

const reply = (long, lat) => ({
  ok: true,
  status: 200,
  json: async () => ({
    message: 'success',
    timestamp: 1700000000,
    iss_position: { longitude: String(long), latitude: String(lat) },
  }),
});

const wait = (ms) => act(async () => { jest.advanceTimersByTime(ms); });

beforeEach(() => {
  jest.useFakeTimers();
  global.fetch = jest.fn();
});

afterEach(() => {
  jest.useRealTimers();
});

test('gets the position right away', async () => {
  fetch.mockResolvedValue(reply(10, 20));
  render(<App />);
  await wait(0);
  expect(screen.getByTestId('map')).toHaveTextContent('10,20');
});

test('keeps updating every 5 seconds', async () => {
  fetch.mockImplementation(async () => reply(fetch.mock.calls.length, 0));
  render(<App />);
  for (let i = 0; i < 4; i++) {
    await wait(5000);
  }
  expect(fetch.mock.calls.length).toBeGreaterThanOrEqual(4);
  expect(screen.getByTestId('map')).toHaveTextContent(`${fetch.mock.calls.length},0`);
});

test('shows no position before the first answer', async () => {
  fetch.mockReturnValue(new Promise(() => {}));
  render(<App />);
  await wait(0);
  expect(screen.getByText('Waiting for position...')).toBeInTheDocument();
  expect(screen.getByTestId('map')).toHaveTextContent('null,null');
});

test('a failed request shows a message, keeps the last position and recovers', async () => {
  fetch
    .mockResolvedValueOnce(reply(10, 20))
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ ok: false, status: 500, json: async () => ({}) })
    .mockResolvedValue(reply(30, 40));
  render(<App />);
  await wait(0);
  await wait(5000);
  expect(screen.getByRole('alert')).toBeInTheDocument();
  expect(screen.getByTestId('map')).toHaveTextContent('10,20');
  await wait(5000);
  expect(screen.getByRole('alert')).toBeInTheDocument();
  await wait(5000);
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByTestId('map')).toHaveTextContent('30,40');
});

test('stops asking after it is closed, also in StrictMode', async () => {
  fetch.mockResolvedValue(reply(10, 20));
  const { unmount } = render(<StrictMode><App /></StrictMode>);
  await wait(5000);
  unmount();
  const calls = fetch.mock.calls.length;
  await wait(20000);
  expect(fetch.mock.calls.length).toBe(calls);
});
