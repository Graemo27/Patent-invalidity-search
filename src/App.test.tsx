import { render, screen } from '@testing-library/react';
import App from './App';

test('renders Patent Invalidity Search heading', () => {
  render(<App />);
  const heading = screen.getByText(/Patent Invalidity Search/i);
  expect(heading).toBeInTheDocument();
});
