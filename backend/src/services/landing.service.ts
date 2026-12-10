import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { AppError } from '../utils/AppError';
import { LandingPageInput } from '../validation/shared';

export async function getLandingPage(eventId: string) {
  const page = await prisma.landingPage.findUnique({
    where: { eventId },
    include: { sections: { orderBy: { position: 'asc' } } },
  });
  if (!page) throw AppError.notFound('Landing page not found');
  return page;
}

/**
 * Saves the whole page at once. The builder edits a local copy and sends the final state,
 * so reordering is simply the order of the `sections` array. Replacing the sections inside a
 * transaction keeps the write atomic: the public page never sees a half-saved layout.
 */
export async function saveLandingPage(eventId: string, input: LandingPageInput) {
  const page = await prisma.landingPage.findUnique({ where: { eventId }, select: { id: true } });
  if (!page) throw AppError.notFound('Landing page not found');

  await prisma.$transaction([
    prisma.landingPage.update({
      where: { id: page.id },
      data: {
        template: input.template,
        theme: input.theme as Prisma.InputJsonValue,
        heroHeading: input.heroHeading,
        heroSubheading: input.heroSubheading ?? null,
        highlights: input.highlights,
      },
    }),
    prisma.landingSection.deleteMany({ where: { landingPageId: page.id } }),
    prisma.landingSection.createMany({
      data: input.sections.map((section, position) => ({
        landingPageId: page.id,
        type: section.type,
        title: section.title,
        isVisible: section.isVisible,
        content: section.content as Prisma.InputJsonValue,
        position,
      })),
    }),
  ]);

  return getLandingPage(eventId);
}
