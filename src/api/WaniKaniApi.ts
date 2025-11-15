import { api, baseUrl } from "./ApiConfig";
import { PagedData, PagingAPI } from "./PagingApi";
import { AxiosResponse } from "axios";

import { SrsLevelName } from "../types/MiscTypes";

import { getSrsLvlBySrsName } from "../services/MiscService/MiscService";
import { ReviewPostItem } from "../types/Review";
import {
  StudyMaterialPostData,
  StudyMaterialPutBody,
} from "../types/StudyMaterial";
import { AssignmentCollection, Collection } from "../types/Collection";
import { PreFlattenedSubject } from "../types/Subject";
import { PreFlattenedAssignment } from "../types/Assignment";

/**
 * Splits an array into smaller chunks of a specified size
 * @param array The array to chunk
 * @param chunkSize The maximum size of each chunk
 * @returns An array of chunks
 */
function chunkArray<T>(array: T[], chunkSize: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += chunkSize) {
    chunks.push(array.slice(i, i + chunkSize));
  }
  return chunks;
}

// TODO: make paging "automatic" where no need to add special case for it
export const WaniKaniAPI = {
  pages: [],
  subjects: [],

  getUser: async function () {
    const url = `${baseUrl}user`;

    const response: AxiosResponse = await api.request({
      url: url,
      method: "GET",
    });

    return response.data;
  },

  getAssignmentsAvailForReview: async function () {
    const url = `${baseUrl}assignments?immediately_available_for_review=true`;

    const reviews: Collection<PreFlattenedAssignment>[] =
      await PagingAPI.iterateOverPages(url, []);
    const reviewsCombined: PagedData<PreFlattenedAssignment> =
      PagingAPI.combinePages(reviews);

    return reviewsCombined;
  },

  getLessons: async function () {
    const url = `${baseUrl}assignments?immediately_available_for_lessons=true`;

    const lessons: Collection<PreFlattenedAssignment>[] =
      await PagingAPI.iterateOverPages(url, []);
    const lessonsCombined: PagedData<PreFlattenedAssignment> =
      PagingAPI.combinePages(lessons);

    return lessonsCombined;
  },

  // TODO: change below functions so passing in types and using one function (getSubjectsByLevel)
  getSubjectsByLevel: async function (level: number) {
    const url = `${baseUrl}subjects?levels=${level}`;

    const subjects: Collection<PreFlattenedSubject>[] =
      await PagingAPI.iterateOverPages(url, []);
    const subjectsCombined: PagedData<PreFlattenedSubject> =
      PagingAPI.combinePages(subjects);

    return subjectsCombined;
  },

  getRadicalSubjectsByLevel: async function (level: number) {
    const url = `${baseUrl}subjects?levels=${level}&types=radical`;

    const radicals: Collection<PreFlattenedSubject>[] =
      await PagingAPI.iterateOverPages(url, []);
    const radicalsCombined: PagedData<PreFlattenedSubject> =
      PagingAPI.combinePages(radicals);

    return radicalsCombined;
  },

  getKanjiSubjectsByLevel: async function (level: number) {
    const url = `${baseUrl}subjects?levels=${level}&types=kanji`;

    const kanji: Collection<PreFlattenedSubject>[] =
      await PagingAPI.iterateOverPages(url, []);
    const kanjiCombined: PagedData<PreFlattenedSubject> =
      PagingAPI.combinePages(kanji);

    return kanjiCombined;
  },

  getSubjectByID: async function (id: number) {
    const url = `${baseUrl}subjects/${id}`;

    const response: AxiosResponse = await api.request({
      url: url,
      method: "GET",
    });

    return response.data;
  },

  getSubjectsBySubjIDs: async function (ids: number[]) {
    // Chunk IDs to avoid URL length limits (max ~500 IDs per request)
    const CHUNK_SIZE = 500;
    const idChunks = chunkArray(ids, CHUNK_SIZE);

    // Fetch subjects for each chunk in parallel
    const chunkPromises = idChunks.map(async (chunk) => {
      const url = `${baseUrl}subjects?ids=${chunk.join(",")}`;
      const subjects: Collection<PreFlattenedSubject>[] =
        await PagingAPI.iterateOverPages(url, []);
      return PagingAPI.combinePages(subjects);
    });

    const chunkResults = await Promise.all(chunkPromises);

    // Combine all chunk results into a single PagedData object
    const combined: PagedData<PreFlattenedSubject> = {
      data: chunkResults.flatMap((result) => result.data),
      total: chunkResults.reduce((sum, result) => sum + result.total, 0),
    };

    return combined;
  },

  getAssignmentsBySubjIDs: async function (
    id: number[]
  ): Promise<AssignmentCollection> {
    const url = `${baseUrl}assignments?subject_ids=${id}`;

    const response: AxiosResponse = await api.request({
      url: url,
      method: "GET",
    });

    return response.data;
  },

  getRadicalAssignmentsByLvl: async function (level: number) {
    const url = `${baseUrl}assignments?levels=${level}&subject_types=radical`;

    const radicals: Collection<PreFlattenedAssignment>[] =
      await PagingAPI.iterateOverPages(url, []);
    const radicalsCombined: PagedData<PreFlattenedAssignment> =
      PagingAPI.combinePages(radicals);

    return radicalsCombined;
  },

  getKanjiAssignmentsByLvl: async function (level: number) {
    const url = `${baseUrl}assignments?levels=${level}&subject_types=kanji`;

    const kanji: Collection<PreFlattenedAssignment>[] =
      await PagingAPI.iterateOverPages(url, []);
    const kanjiCombined: PagedData<PreFlattenedAssignment> =
      PagingAPI.combinePages(kanji);

    return kanjiCombined;
  },

  getAssignmentsByStage: async function (srsLvl: SrsLevelName) {
    const lvlRange = getSrsLvlBySrsName(srsLvl);
    const url = `${baseUrl}assignments?srs_stages=${lvlRange}&started=true`;

    const assignments: Collection<PreFlattenedAssignment>[] =
      await PagingAPI.iterateOverPages(url, []);
    const assignmentsCombined: PagedData<PreFlattenedAssignment> =
      PagingAPI.combinePages(assignments);

    return assignmentsCombined;
  },

  getAssignmentsAvailableInRange: async function (
    startDateIsoString: string,
    endDateIsoString: string
  ) {
    const url = `${baseUrl}assignments?available_after=${startDateIsoString}&available_before=${endDateIsoString}`;

    const assignments = await PagingAPI.iterateOverPages(url, []);
    const assignmentsCombined = PagingAPI.combinePages(assignments);

    return assignmentsCombined;
  },

  getStudyMaterialsBySubjIDs: async function (subjIDs: number[]) {
    const url = `${baseUrl}study_materials?subject_ids=${subjIDs}`;

    const response: AxiosResponse = await api.request({
      url: url,
      method: "GET",
    });

    return response.data;
  },

  putStudyMaterialsByMaterialID: async function (
    studyMaterialID: number,
    updatedStudyMaterials: StudyMaterialPutBody
  ) {
    const url = `${baseUrl}study_materials/${studyMaterialID}`;

    const response: AxiosResponse = await api.request({
      url: url,
      method: "PUT",
      data: updatedStudyMaterials,
    });

    return response.data;
  },

  postStudyMaterials: async function (
    studyMaterialData: StudyMaterialPostData
  ) {
    const url = `${baseUrl}study_materials`;

    const response: AxiosResponse = await api.request({
      url: url,
      method: "POST",
      data: studyMaterialData,
    });

    return response.data;
  },

  getAllSubjects: async function (nextUrl: string = "") {
    const url = nextUrl !== "" ? nextUrl : `${baseUrl}subjects`;

    const response: AxiosResponse = await api.request({
      url: url,
      method: "GET",
    });

    return response.data;
  },

  postReview: async function (reviewData: ReviewPostItem) {
    const url = `${baseUrl}reviews`;

    const response: AxiosResponse = await api.request({
      url: url,
      method: "POST",
      data: {
        review: reviewData,
      },
    });

    return response.data;
  },

  startAssignment: async function (assignmentID: number) {
    const url = `${baseUrl}assignments/${assignmentID}/start`;

    const response: AxiosResponse = await api.request({
      url: url,
      method: "PUT",
    });

    return response.data;
  },
};
