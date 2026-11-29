import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from './App';

describe('workspace shell', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('creates a task, completes it, and reloads the saved task', async () => {
    const user = userEvent.setup();
    const firstRender = render(<App />);

    await user.click(screen.getByRole('button', { name: 'New task' }));
    await user.type(screen.getByLabelText('Task name'), 'Prepare project plan');
    await user.click(screen.getByRole('button', { name: 'Add task' }));
    await user.click(await screen.findByRole('button', { name: /^Tasks/ }));
    await user.click(
      await screen.findByRole('button', { name: 'Complete Prepare project plan' }),
    );

    firstRender.unmount();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /^Tasks/ }));
    await user.click(screen.getByRole('button', { name: 'Completed' }));

    expect(await screen.findByText('Prepare project plan')).toBeInTheDocument();
  });

  it('does not overwrite unreadable saved tasks', async () => {
    const invalidData = '{invalid json';
    window.localStorage.setItem('dm-studio.tasks.v1', invalidData);
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Saved tasks are unreadable',
    );
    expect(screen.getByRole('button', { name: 'New task' })).toBeDisabled();
    expect(window.localStorage.getItem('dm-studio.tasks.v1')).toBe(invalidData);
  });

  it('saves quick captures to the inbox', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('Capture title'), 'Prototype journal');
    await user.selectOptions(screen.getByLabelText('Capture type'), 'note');
    await user.click(screen.getByRole('button', { name: 'Save to inbox' }));
    await user.click(await screen.findByRole('button', { name: 'Inbox / Capture' }));

    expect(await screen.findByText('Prototype journal')).toBeInTheDocument();
  });

  it('navigates to modules while clearly showing AI is not connected', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Open command palette' }));
    await user.type(screen.getByRole('textbox', { name: 'Search commands and workspace' }), 'AI Studio');
    await user.click(screen.getByRole('option', { name: /AI Studio/ }));

    expect(await screen.findByRole('heading', { name: 'AI Studio' })).toBeInTheDocument();
    expect(screen.getByText(/This workspace makes no model calls/)).toBeInTheDocument();
  });

  it('shows the portfolio website and professional profile links', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Expand PERSONAL BRAND navigation' }));
    await user.click(screen.getByRole('button', { name: 'Portfolio' }));

    const portfolio = await screen.findByRole('link', { name: /Visit my portfolio/ });
    const linkedin = screen.getByRole('link', { name: /LinkedIn/ });
    const github = screen.getByRole('link', { name: /GitHub/ });
    expect(portfolio).toHaveAttribute('href', 'https://dhanush-mohanasundaram.github.io/MY-WEBISTE-2.0/');
    expect(linkedin).toHaveAttribute('href', 'https://www.linkedin.com/in/dhanush-dhanush7/');
    expect(github).toHaveAttribute('href', 'https://github.com/dhanush-mohanasundaram');
    expect(portfolio).toHaveAttribute('target', '_blank');
    expect(screen.getByText(/does not connect to or sync data/)).toBeInTheDocument();
  });

  it('starts with no fabricated workspace records', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Your day, in focus.' })).toBeInTheDocument();
    expect(screen.queryByText('EXAMPLE DATA')).not.toBeInTheDocument();
    expect(screen.queryByText('Software Development Engineer')).not.toBeInTheDocument();
    expect(screen.queryByText('AI Career Architect')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Goals & Vision' }));
    expect(await screen.findByText('No goals yet')).toBeInTheDocument();
    expect(screen.queryByText('Become a strong software engineer')).not.toBeInTheDocument();
  });

  it('persists dashboard visibility, order, and width preferences', async () => {
    const user = userEvent.setup();
    const firstRender = render(<App />);

    await user.click(screen.getByRole('button', { name: 'Customize' }));
    await user.click(screen.getByRole('button', { name: 'Move Planning timeline up' }));
    await user.click(screen.getByRole('button', { name: 'Make Planning timeline wide' }));
    await user.click(screen.getByRole('button', { name: 'Hide Planning timeline' }));
    await user.click(screen.getByRole('button', { name: 'Close dashboard customization' }));

    expect(screen.queryByRole('heading', { name: 'Coming into view' })).not.toBeInTheDocument();
    expect(window.localStorage.getItem('dm-studio.dashboard-layout.v1')).toContain('"wide":["upcoming"]');

    firstRender.unmount();
    render(<App />);
    await waitFor(() => {
      expect(screen.queryByRole('heading', { name: 'Coming into view' })).not.toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: 'Customize' }));
    await user.click(screen.getByRole('button', { name: 'Show Planning timeline' }));
    await user.click(screen.getByRole('button', { name: 'Close dashboard customization' }));
    expect(screen.getByRole('heading', { name: 'Coming into view' })).toBeInTheDocument();
  }, 12000);

  it('opens focus mode and supports starting, pausing, resuming, and resetting a session', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Open focus mode' }));
    const dialog = screen.getByRole('dialog', { name: 'A little room for deep work' });
    await user.click(within(dialog).getByRole('button', { name: 'Start focus' }));
    expect(within(dialog).getByRole('button', { name: 'Pause session' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Pause session' }));
    expect(within(dialog).getByRole('button', { name: 'Resume session' })).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Reset' }));
    expect(within(dialog).getByRole('button', { name: 'Start focus' })).toBeInTheDocument();
  });

  it('pre-fills today when planning a task from the execution center', async () => {
    const user = userEvent.setup();
    render(<App />);
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    await user.click(screen.getByRole('button', { name: 'Plan a task' }));
    expect(screen.getByLabelText('Due date')).toHaveValue(today);
  });

  it('surfaces and offers recovery for an unreadable dashboard layout', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('dm-studio.dashboard-layout.v1', '{invalid json');
    render(<App />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Saved dashboard layout is unreadable');
    await user.click(screen.getByRole('button', { name: 'Reset dashboard preferences' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Customize' })).toBeEnabled();
    expect(window.localStorage.getItem('dm-studio.dashboard-layout.v1')).toContain('"hidden":[]');
  });

  it('saves universal capture kinds as inbox entries', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.selectOptions(screen.getByLabelText('Capture type'), 'expense');
    await user.type(screen.getByLabelText('Capture title'), 'Taxi receipt to categorize');
    await user.click(screen.getByRole('button', { name: 'Save to inbox' }));
    await user.click(await screen.findByRole('button', { name: 'Inbox / Capture' }));

    expect(await screen.findByText('Taxi receipt to categorize')).toBeInTheDocument();
    expect(screen.getByText(/Expense note ·/)).toBeInTheDocument();
  });

  it('collapses navigation groups without losing access to their pages', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Expand CAREER navigation' }));
    expect(screen.getByRole('button', { name: 'Career OS' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Collapse CAREER navigation' }));
    expect(screen.queryByRole('button', { name: 'Career OS' })).not.toBeInTheDocument();
  });

  it('executes quick actions from the command palette with the keyboard', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Open command palette' }));
    const search = screen.getByRole('textbox', { name: 'Search commands and workspace' });
    await user.keyboard('{ArrowDown}{Enter}');

    expect(await screen.findByRole('dialog', { name: 'Add to your workspace' })).toBeInTheDocument();
    expect(screen.getByLabelText('Capture as')).toHaveValue('idea');
    expect(search).not.toBeInTheDocument();
  });
});
