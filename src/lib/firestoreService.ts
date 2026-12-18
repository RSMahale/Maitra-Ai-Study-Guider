import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  ChatMessageRecord,
  QuizAttemptRecord,
  SolvedQuestionRecord,
  SolvedSolution,
  StudyLevel,
  StudyMilestone,
  StudyPathRecord,
  SubjectId,
  UserProfile,
} from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

function clampString(val: string, maxLen: number): string {
  return (val || '').trim().slice(0, maxLen);
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    const today = getTodayKey();
    if (!snap.exists()) {
      const profilePayload: Record<string, unknown> = {
        uid: user.uid,
        displayName: clampString(user.displayName || 'Student', 120) || 'Student',
        email: clampString(user.email || '', 200),
        xp: 50,
        streakDays: 1,
        questionsSolved: 0,
        quizzesCompleted: 0,
        totalQuizQuestions: 0,
        totalQuizCorrect: 0,
        mathSolved: 0,
        physicsSolved: 0,
        chemistrySolved: 0,
        geometrySolved: 0,
        astronomySolved: 0,
        lastActiveDate: today,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.photoURL) {
        profilePayload.photoURL = clampString(user.photoURL, 500);
      }
      await setDoc(userRef, profilePayload);
      const freshSnap = await getDoc(userRef);
      return freshSnap.data() as UserProfile;
    }

    const existing = snap.data() as UserProfile;
    const yesterday = getYesterdayKey();
    let nextStreak = existing.streakDays || 1;
    if (existing.lastActiveDate !== today) {
      nextStreak = existing.lastActiveDate === yesterday ? nextStreak + 1 : 1;
      await updateDoc(userRef, {
        streakDays: nextStreak,
        lastActiveDate: today,
        updatedAt: serverTimestamp(),
      });
    }
    return { ...existing, streakDays: nextStreak, lastActiveDate: today };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function saveSolvedQuestion(
  uid: string,
  solution: SolvedSolution
): Promise<SolvedQuestionRecord> {
  const colPath = `users/${uid}/solvedQuestions`;
  const docRef = doc(collection(db, 'users', uid, 'solvedQuestions'));
  const stepTitles = solution.steps.slice(0, 12).map((s) => clampString(s.title, 120));
  const payload = {
    ownerId: uid,
    prompt: clampString(solution.prompt, 1000),
    title: clampString(solution.title, 200),
    subject: solution.subject,
    recommendedModel: solution.recommendedModel,
    finalAnswer: clampString(solution.finalAnswer, 1000),
    keyTakeaway: clampString(solution.keyTakeaway, 600),
    stepTitles,
    xpEarned: Math.max(0, Math.min(500, Math.round(solution.xpEarned || 30))),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colPath}/${docRef.id}`);
  }

  const subjectFieldMap: Record<SubjectId, string> = {
    math: 'mathSolved',
    physics: 'physicsSolved',
    chemistry: 'chemistrySolved',
    geometry: 'geometrySolved',
    astronomy: 'astronomySolved',
  };
  const subjectField = subjectFieldMap[solution.subject] || 'mathSolved';

  try {
    await updateDoc(doc(db, 'users', uid), {
      xp: increment(payload.xpEarned),
      questionsSolved: increment(1),
      [subjectField]: increment(1),
      lastActiveDate: getTodayKey(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  return {
    id: docRef.id,
    ...payload,
  };
}

export async function fetchSolvedQuestions(uid: string): Promise<SolvedQuestionRecord[]> {
  const colPath = `users/${uid}/solvedQuestions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'solvedQuestions'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SolvedQuestionRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function saveQuizAttempt(
  uid: string,
  attempt: {
    topic: string;
    subject: SubjectId;
    score: number;
    totalQuestions: number;
    maxCombo: number;
    xpEarned: number;
  }
): Promise<QuizAttemptRecord> {
  const colPath = `users/${uid}/quizAttempts`;
  const docRef = doc(collection(db, 'users', uid, 'quizAttempts'));
  const payload = {
    ownerId: uid,
    topic: clampString(attempt.topic, 160),
    subject: attempt.subject,
    score: Math.max(0, Math.min(50, Math.round(attempt.score))),
    totalQuestions: Math.max(1, Math.min(50, Math.round(attempt.totalQuestions))),
    maxCombo: Math.max(0, Math.min(50, Math.round(attempt.maxCombo))),
    xpEarned: Math.max(0, Math.min(2000, Math.round(attempt.xpEarned))),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colPath}/${docRef.id}`);
  }

  try {
    await updateDoc(doc(db, 'users', uid), {
      xp: increment(payload.xpEarned),
      quizzesCompleted: increment(1),
      totalQuizQuestions: increment(payload.totalQuestions),
      totalQuizCorrect: increment(payload.score),
      lastActiveDate: getTodayKey(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  return {
    id: docRef.id,
    ...payload,
  };
}

export async function fetchQuizAttempts(uid: string): Promise<QuizAttemptRecord[]> {
  const colPath = `users/${uid}/quizAttempts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'quizAttempts'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<QuizAttemptRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function createStudyPathRecord(
  uid: string,
  input: {
    title: string;
    subject: SubjectId;
    level: StudyLevel;
    goal: string;
    milestones: StudyMilestone[];
  }
): Promise<StudyPathRecord> {
  const colPath = `users/${uid}/studyPaths`;
  const docRef = doc(collection(db, 'users', uid, 'studyPaths'));
  const milestones = input.milestones.slice(0, 12);
  const payload = {
    ownerId: uid,
    title: clampString(input.title, 180),
    subject: input.subject,
    level: input.level,
    goal: clampString(input.goal, 400),
    milestones,
    completedMilestoneIds: [] as string[],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colPath}/${docRef.id}`);
  }

  return {
    id: docRef.id,
    ...payload,
  };
}

export async function fetchStudyPaths(uid: string): Promise<StudyPathRecord[]> {
  const colPath = `users/${uid}/studyPaths`;
  try {
    const q = query(
      collection(db, 'users', uid, 'studyPaths'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyPathRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function toggleStudyMilestone(
  uid: string,
  pathId: string,
  nextCompletedIds: string[]
): Promise<void> {
  const docPath = `users/${uid}/studyPaths/${pathId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'studyPaths', pathId), {
      completedMilestoneIds: nextCompletedIds.slice(0, 12),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, docPath);
  }
}

export async function deleteStudyPathRecord(uid: string, pathId: string): Promise<void> {
  const docPath = `users/${uid}/studyPaths/${pathId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'studyPaths', pathId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function saveChatMessage(
  uid: string,
  msg: {
    role: 'user' | 'assistant';
    content: string;
    recommendedModel: string;
  }
): Promise<ChatMessageRecord> {
  const colPath = `users/${uid}/chatMessages`;
  const docRef = doc(collection(db, 'users', uid, 'chatMessages'));
  const payload = {
    ownerId: uid,
    role: msg.role,
    content: clampString(msg.content, 4000) || '...',
    recommendedModel: clampString(msg.recommendedModel, 40),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${colPath}/${docRef.id}`);
  }

  return {
    id: docRef.id,
    ...payload,
  };
}

export async function fetchChatMessages(uid: string): Promise<ChatMessageRecord[]> {
  const colPath = `users/${uid}/chatMessages`;
  try {
    const q = query(
      collection(db, 'users', uid, 'chatMessages'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'asc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatMessageRecord, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}
