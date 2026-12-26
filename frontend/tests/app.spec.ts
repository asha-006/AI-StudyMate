
import { test, expect } from '@playwright/test';

test.describe('AI StudyMate - Login', () => {
  test('should display login page', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'AI StudyMate' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();
    await expect(page.getByPlaceholder('Enter your email')).toBeVisible();
    await expect(page.getByPlaceholder('Enter your password')).toBeVisible();
  });

  test('should navigate to signup page', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Sign up' }).click();

    await expect(page.getByRole('heading', { name: 'Create Account' })).toBeVisible();
  });

  test('should show error for invalid login', async ({ page }) => {
    await page.route('**/auth/login', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ detail: 'Incorrect email or password' }),
      });
    });

    await page.goto('/');

    await page.getByPlaceholder('Enter your email').fill('invalid@example.com');
    await page.getByPlaceholder('Enter your password').fill('wrongpassword');
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.getByText('Incorrect email or password')).toBeVisible();
  });

  test('should login successfully with mocked API', async ({ page }) => {
    await page.route('**/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          access_token: 'test-token',
          user: {
            id: 99,
            full_name: 'Test User',
            email: 'test@example.com',
          },
        }),
      });
    });

    await page.route('**/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.goto('/');

    await page.getByPlaceholder('Enter your email').fill('test@example.com');
    await page.getByPlaceholder('Enter your password').fill('testpassword');
    await page.getByRole('button', { name: 'Login' }).click();

    await expect(page.getByText('Test User')).toBeVisible();
    await expect(page.getByRole('button', { name: /Dashboard/ })).toBeVisible();
  });
});

test.describe('AI StudyMate - Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('access_token', 'test-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        })
      );
    });

    await page.route('**/auth/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.goto('/');
  });

  test('should display all sidebar navigation items', async ({ page }) => {
    await expect(page.getByRole('button', { name: /Dashboard/ }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'My Documents' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Ask AI/ }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Summaries' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'My Progress' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Profile' })).toBeVisible();
  });

  test('should navigate to Profile and logout', async ({ page }) => {
    await page.getByRole('button', { name: 'Profile' }).click();

    await expect(page.getByText('Test User').first()).toBeVisible();

    await page.getByRole('button', { name: 'Logout', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Login' })).toBeVisible();

    await expect.poll(async () => {
      return page.evaluate(() => localStorage.getItem('access_token'));
    }).toBeNull();
  });
});


test.describe('AI StudyMate - Documents', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('access_token', 'test-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        })
      );
    });
  });

  test('should display empty documents page', async ({ page }) => {
    await page.route('**/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.route('**/documents', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ documents: [] }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'My Documents' }).click();

    await expect(
      page.getByRole('heading', { name: 'My Documents' })
    ).toBeVisible();

    await expect(
      page.getByText('No documents uploaded yet')
    ).toBeVisible();
  });

  test('should display uploaded PDF', async ({ page }) => {
    await page.route('**/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.route('**/documents', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          documents: [
            {
              id: 1,
              filename: 'sample.pdf',
              total_pages: 5,
              total_chunks: 10,
              stored_chunks: 10,
              created_at: '2026-12-23T10:00:00',
            },
          ],
        }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'My Documents' }).click();

    await expect(page.getByText('sample.pdf')).toBeVisible();
    await expect(page.getByText('5 pages · 10 chunks indexed')).toBeVisible();
  });

  test('should show upload error for invalid file', async ({ page }) => {
    await page.route('**/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.route('**/documents', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ documents: [] }),
      });
    });

    page.on('dialog', async dialog => {
      expect(dialog.message()).toContain('valid PDF');
      await dialog.accept();
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'My Documents' }).click();

    const fileInput = page.locator('input[type="file"]').first();

    await fileInput.setInputFiles({
      name: 'invalid.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('Invalid file'),
    });
  });
});


test.describe('AI StudyMate - Ask AI', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('access_token', 'test-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        })
      );
    });

    await page.route('**/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: /Ask AI/ }).first().click();
  });

  test('should display Ask AI page', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: /Ask AI Assistant/ })
    ).toBeVisible();

    await expect(
      page.getByText('What would you like to learn today?')
    ).toBeVisible();

    await expect(
      page.getByPlaceholder('Ask anything about your study materials...')
    ).toBeVisible();
  });

  test('should fill input when suggested question is clicked', async ({ page }) => {
    await page.getByRole('button', {
      name: 'Explain Machine Learning',
    }).click();

    await expect(
      page.getByPlaceholder('Ask anything about your study materials...')
    ).toHaveValue('Explain Machine Learning');
  });

  test('should submit question and display AI answer with PDF source', async ({ page }) => {
    await page.route('**/ask', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          answer: 'Artificial Intelligence enables machines to perform intelligent tasks.',
          sources: [
            {
              filename: 'sample.pdf',
              page_number: 3,
            },
          ],
        }),
      });
    });

    const input = page.getByPlaceholder(
      'Ask anything about your study materials...'
    );

    await input.fill('What is Artificial Intelligence?');
    await page.getByRole('button', { name: /Send/ }).click();

    await expect(
      page.getByText('Artificial Intelligence enables machines to perform intelligent tasks.')
    ).toBeVisible();

    await expect(page.getByText('sample.pdf')).toBeVisible();
    await expect(page.getByText('Page 3')).toBeVisible();
  });

  test('should display API error message', async ({ page }) => {
    await page.route('**/ask', async route => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          detail: 'AI service temporarily unavailable',
        }),
      });
    });

    await page.getByPlaceholder(
      'Ask anything about your study materials...'
    ).fill('Explain Deep Learning');

    await page.getByRole('button', { name: /Send/ }).click();

    await expect(
      page.getByText('AI service temporarily unavailable')
    ).toBeVisible();
  });

  test('should not submit an empty question', async ({ page }) => {
    await expect(
      page.getByRole('button', { name: /Send/ })
    ).toBeDisabled();
  });
});


test.describe('AI StudyMate - Summaries', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('access_token', 'test-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        })
      );
    });

    await page.route('**/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: 'Summaries' }).click();
  });

  test('should display Summaries page', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'AI Summaries' })
    ).toBeVisible();

    await expect(
      page.getByRole('heading', { name: 'Upload Study PDF' })
    ).toBeVisible();

    await expect(
      page.getByRole('button', { name: 'Generate Summary' })
    ).toBeDisabled();
  });

  test('should display selected PDF filename', async ({ page }) => {
    await page.locator('input[type="file"]').setInputFiles({
      name: 'study-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await expect(
      page.getByText('Selected: study-notes.pdf')
    ).toBeVisible();

    await expect(
      page.getByRole('button', { name: 'Generate Summary' })
    ).toBeEnabled();
  });

  test('should generate and display AI summary', async ({ page }) => {
    await page.route('**/summarize', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          summary: 'Artificial Intelligence helps machines perform tasks that normally require human intelligence.',
          filename: 'study-notes.pdf',
        }),
      });
    });

    await page.locator('input[type="file"]').setInputFiles({
      name: 'study-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await page.getByRole('button', { name: 'Generate Summary' }).click();

    await expect(
      page.getByRole('heading', { name: 'Generated Summary' })
    ).toBeVisible();

    await expect(
      page.getByText('Artificial Intelligence helps machines perform tasks that normally require human intelligence.')
    ).toBeVisible();

    await expect(
      page.getByText('Document: study-notes.pdf')
    ).toBeVisible();
  });

  test('should display API error when summary generation fails', async ({ page }) => {
    await page.route('**/summarize', async route => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          detail: 'Summary generation failed',
        }),
      });
    });

    await page.locator('input[type="file"]').setInputFiles({
      name: 'study-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await page.getByRole('button', { name: 'Generate Summary' }).click();

    await expect(
      page.getByText('Summary generation failed')
    ).toBeVisible();
  });
});


test.describe('AI StudyMate - Quizzes', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('access_token', 'test-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        })
      );
    });

    await page.route('**/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: /Dashboard/ }).first().click();
    await page.getByRole('button', { name: /Quizzes/ }).click();
  });

  test('should display Quiz page', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'AI Quiz Generator' })
    ).toBeVisible();

    await expect(
      page.getByRole('heading', { name: 'Upload Study Material' })
    ).toBeVisible();

    await expect(
      page.getByRole('button', { name: 'Generate Quiz' })
    ).toBeVisible();
  });

  test('should display selected PDF filename', async ({ page }) => {
    await page.locator('input[type="file"]').setInputFiles({
      name: 'quiz-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await expect(
      page.getByText('Selected: quiz-notes.pdf')
    ).toBeVisible();
  });

  test('should generate quiz questions', async ({ page }) => {
    await page.route('**/quiz', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          questions: [
            {
              question: 'What is Artificial Intelligence?',
              options: {
                A: 'Machine intelligence',
                B: 'Computer hardware',
                C: 'Programming language',
                D: 'Operating system',
              },
              correct_answer: 'A',
              explanation: 'AI enables machines to perform intelligent tasks.',
            },
          ],
        }),
      });
    });

    await page.locator('input[type="file"]').setInputFiles({
      name: 'quiz-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await page.getByRole('button', { name: 'Generate Quiz' }).click();

    await expect(
      page.getByRole('heading', { name: 'Your Quiz' })
    ).toBeVisible();

    await expect(
      page.getByText('What is Artificial Intelligence?')
    ).toBeVisible();

    await expect(page.getByText('1 Questions')).toBeVisible();
  });

  test('should calculate score and save quiz progress', async ({ page }) => {
    await page.route('**/quiz', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          questions: [
            {
              question: 'What is AI?',
              options: {
                A: 'Artificial Intelligence',
                B: 'Internet',
                C: 'Hardware',
                D: 'Database',
              },
              correct_answer: 'A',
              explanation: 'AI means Artificial Intelligence.',
            },
          ],
        }),
      });
    });

    await page.route('**/progress/quiz-completion', async route => {
      const body = route.request().postDataJSON();

      expect(body).toEqual({
        score: 1,
        total: 1,
      });

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Progress saved' }),
      });
    });

    await page.locator('input[type="file"]').setInputFiles({
      name: 'quiz-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await page.getByRole('button', { name: 'Generate Quiz' }).click();

    await page.getByRole('radio', { name: /A\./ }).check();

    await page.getByRole('button', { name: 'Submit Quiz' }).click();

    await expect(
      page.getByRole('heading', { name: 'Quiz Completed!' })
    ).toBeVisible();

    await expect(page.getByText('Your Score: 1 / 1')).toBeVisible();

    await expect(page.getByText(/AI means Artificial Intelligence/)).toBeVisible();
  });

  test('should display error when quiz generation fails', async ({ page }) => {
    await page.route('**/quiz', async route => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          detail: 'Quiz generation failed',
        }),
      });
    });

    await page.locator('input[type="file"]').setInputFiles({
      name: 'quiz-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await page.getByRole('button', { name: 'Generate Quiz' }).click();

    await expect(
      page.getByText('Quiz generation failed')
    ).toBeVisible();
  });
});


test.describe('AI StudyMate - Flashcards', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('access_token', 'test-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        })
      );
    });

    await page.route('**/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: /Dashboard/ }).first().click();
    await page.getByRole('button', { name: /Create Flashcards/ }).click();
  });

  test('should display Flashcards page', async ({ page }) => {
    await expect(
      page.getByRole('heading', { name: 'AI Flashcards' })
    ).toBeVisible();

    await expect(
      page.getByRole('heading', { name: 'Upload Study Material' })
    ).toBeVisible();

    await expect(
      page.getByRole('button', { name: 'Generate Flashcards' })
    ).toBeVisible();
  });

  test('should display selected PDF filename', async ({ page }) => {
    await page.locator('input[type="file"]').setInputFiles({
      name: 'flashcard-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await expect(
      page.getByText('Selected: flashcard-notes.pdf')
    ).toBeVisible();
  });

  test('should generate flashcards', async ({ page }) => {
    await page.route('**/flashcards', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          flashcards: [
            {
              question: 'What is Artificial Intelligence?',
              answer: 'AI enables machines to perform intelligent tasks.',
            },
            {
              question: 'What is Machine Learning?',
              answer: 'ML allows systems to learn from data.',
            },
          ],
        }),
      });
    });

    await page.locator('input[type="file"]').setInputFiles({
      name: 'flashcard-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await page.getByRole('button', { name: 'Generate Flashcards' }).click();

    await expect(
      page.getByRole('heading', { name: 'Study Cards' })
    ).toBeVisible();

    await expect(
      page.getByText('What is Artificial Intelligence?')
    ).toBeVisible();

    await expect(page.getByText('Card 1 of 2')).toBeVisible();
  });

  test('should reveal answer and update studied count', async ({ page }) => {
    await page.route('**/flashcards', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          flashcards: [
            {
              question: 'What is AI?',
              answer: 'Artificial Intelligence',
            },
          ],
        }),
      });
    });

    await page.route('**/progress/flashcard-studied', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Progress saved' }),
      });
    });

    await page.locator('input[type="file"]').setInputFiles({
      name: 'flashcard-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await page.getByRole('button', { name: 'Generate Flashcards' }).click();

    await page.getByRole('button', { name: /reveal answer/ }).click();

    await expect(page.getByText('Artificial Intelligence')).toBeVisible();

    await expect(
      page.getByText('Studied 1 of 1 cards.')
    ).toBeVisible();

    await expect(page.getByText('Answer', { exact: true })).toBeVisible();
  });

  test('should navigate to next flashcard', async ({ page }) => {
    await page.route('**/flashcards', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          flashcards: [
            {
              question: 'What is AI?',
              answer: 'Artificial Intelligence',
            },
            {
              question: 'What is ML?',
              answer: 'Machine Learning',
            },
          ],
        }),
      });
    });

    await page.locator('input[type="file"]').setInputFiles({
      name: 'flashcard-notes.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 test file'),
    });

    await page.getByRole('button', { name: 'Generate Flashcards' }).click();

    await page.getByRole('button', { name: 'Next' }).click();

    await expect(page.getByText('What is ML?')).toBeVisible();
    await expect(page.getByText('Card 2 of 2')).toBeVisible();
  });
});



test.describe('AI StudyMate - Progress', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('access_token', 'test-token');
      localStorage.setItem(
        'user',
        JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        })
      );
    });

    await page.route('**/auth/me', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 99,
          full_name: 'Test User',
          email: 'test@example.com',
        }),
      });
    });

    await page.route('**/progress', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          total_uploads: 3,
          total_questions: 12,
          completed_quizzes: 4,
          average_score: 85,
          flashcard_sets_generated: 2,
          flashcards_studied: 10,
          recent_activities: [
            {
              activity_type: 'quiz_completed',
              description: 'Completed AI Fundamentals Quiz',
              score: 8,
              total: 10,
              created_at: '2026-12-23T12:00:00',
            },
          ],
        }),
      });
    });

    await page.goto('/');
    await page.getByRole('button', { name: /My Progress/ }).click();
  });

  test('should display Progress page', async ({ page }) => {
    await expect(
      page.getByText('My Progress', { exact: true })
    ).toBeVisible();

    await expect(
      page.getByText('Recent Learning Activity')
    ).toBeVisible();
  });

  test('should display learning statistics', async ({ page }) => {
    await expect(page.getByText('PDFs Uploaded')).toBeVisible();
    await expect(page.getByText('Questions Asked')).toBeVisible();
    await expect(page.getByText('Quizzes Completed')).toBeVisible();
    await expect(page.getByText('Flashcards Studied')).toBeVisible();

    await expect(page.getByText('3', { exact: true })).toBeVisible();
    await expect(page.getByText('12', { exact: true })).toBeVisible();
    await expect(page.getByText('4', { exact: true })).toBeVisible();
    await expect(page.getByText('10', { exact: true })).toBeVisible();
  });

  test('should display recent learning activity', async ({ page }) => {
    await expect(
      page.getByText('Completed AI Fundamentals Quiz')
    ).toBeVisible();

    await expect(page.getByText('Quiz Completed')).toBeVisible();
    await expect(page.getByText('Score: 8/10')).toBeVisible();
  });

  test('should refresh progress data', async ({ page }) => {
    let requestCount = 0;

    page.on('request', request => {
      if (
        request.url().endsWith('/progress') &&
        request.method() === 'GET'
      ) {
        requestCount++;
      }
    });

    await page.getByRole('button', { name: 'Refresh' }).click();

    await expect.poll(() => requestCount).toBe(1);
    await expect(page.getByText('PDFs Uploaded')).toBeVisible();
  });

  test('should display empty activity message', async ({ page }) => {
    await page.route('**/progress', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          total_uploads: 0,
          total_questions: 0,
          completed_quizzes: 0,
          average_score: 0,
          flashcard_sets_generated: 0,
          flashcards_studied: 0,
          recent_activities: [],
        }),
      });
    });

    await page.getByRole('button', { name: 'Refresh' }).click();

    await expect(
      page.getByText(
        'No learning activities yet. Start learning to track your progress!'
      )
    ).toBeVisible();
  });
});
