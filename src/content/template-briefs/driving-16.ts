import type { TemplateBriefSchema } from './index';
import { optionKey, rowValues, sampleChoice, whenOwn } from './shared';

// driving-16 (Steady On, 3D). Content mirrors src/content/driving-demo.ts: the
// lessons list, each with a name and one line. The car demos on the 3D island
// (roundabouts, parking, hill starts) are confirmed on the call.
const gearbox = {
  both: 'Manual and automatic',
  manual: 'Manual only',
  auto: 'Automatic only',
};

export const driving16: TemplateBriefSchema = {
  id: 'driving-16',
  prefix: 'driving',
  files: {
    car: 'Photos of your tuition car (up to 4)',
    team: 'Instructor photos',
  },
  sections: [
    {
      title: 'Your lessons',
      fields: [
        sampleChoice(
          'drivingLessonsSource',
          'Lessons you offer',
          'List 3 to 5 kinds of lesson, in your own words. Please don’t add prices, pass rates, test dates or claims about grades or approval here.',
        ),
        {
          id: 'drivingLessons',
          label: 'Your lessons',
          type: 'rows',
          when: whenOwn('drivingLessonsSource'),
          repeat: {
            title: (n) => `Lesson ${n}`,
            add: 'Add a lesson',
            remove: (n) => `Remove lesson ${n}`,
            min: 3,
            max: 5,
            fields: [
              {
                key: 'name',
                label: 'Lesson name, like Refresher lessons',
                type: 'text',
                maxLength: 32,
              },
              {
                key: 'line',
                label: 'What you tell learners, in one line',
                type: 'text',
                maxLength: 110,
              },
            ],
          },
        },
        {
          id: 'drivingGearbox',
          label: 'Which gearboxes you teach in',
          type: 'single',
          options: Object.values(gearbox),
        },
      ],
    },
  ],
  toTemplateData(answers, rows) {
    const lessons = rowValues(answers, rows, 'drivingLessonsSource', 'drivingLessons');
    return {
      lessons: lessons?.map(({ name, line }) => ({ name, line })) ?? null,
      gearbox: optionKey(gearbox, answers.drivingGearbox),
    };
  },
};
