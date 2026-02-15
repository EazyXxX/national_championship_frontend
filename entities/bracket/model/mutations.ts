import { gql } from "@apollo/client";

// Мутации для судей
export const CREATE_JUDGE = gql`
  mutation CreateJudge($firstName: String!, $lastName: String!, $middleName: String, $phone: String, $email: String) {
    createJudge(firstName: $firstName, lastName: $lastName, middleName: $middleName, phone: $phone, email: $email) {
      id
      firstName
      lastName
      middleName
      phone
      email
      isActive
    }
  }
`;

export const UPDATE_JUDGE = gql`
  mutation UpdateJudge($id: ID!, $firstName: String, $lastName: String, $middleName: String, $phone: String, $email: String, $isActive: Boolean) {
    updateJudge(id: $id, firstName: $firstName, lastName: $lastName, middleName: $middleName, phone: $phone, email: $email, isActive: $isActive) {
      id
      firstName
      lastName
      middleName
      phone
      email
      isActive
    }
  }
`;

export const DELETE_JUDGE = gql`
  mutation DeleteJudge($id: ID!) {
    deleteJudge(id: $id) {
      id
    }
  }
`;

export const ASSIGN_JUDGE_TO_EVENT = gql`
  mutation AssignJudgeToEvent($eventId: ID!, $judgeId: ID!) {
    assignJudgeToEvent(eventId: $eventId, judgeId: $judgeId) {
      id
      event {
        id
        title
      }
      judge {
        id
        firstName
        lastName
      }
    }
  }
`;

export const REMOVE_JUDGE_FROM_EVENT = gql`
  mutation RemoveJudgeFromEvent($eventId: ID!, $judgeId: ID!) {
    removeJudgeFromEvent(eventId: $eventId, judgeId: $judgeId) {
      id
    }
  }
`;

// Мутации для ковров
export const CREATE_MAT = gql`
  mutation CreateMat($eventId: ID!, $name: String!, $number: Int!) {
    createMat(eventId: $eventId, name: $name, number: $number) {
      id
      name
      number
      event {
        id
        title
      }
      judges {
        id
        judge {
          id
          firstName
          lastName
        }
        role
      }
    }
  }
`;

export const UPDATE_MAT = gql`
  mutation UpdateMat($id: ID!, $name: String, $number: Int) {
    updateMat(id: $id, name: $name, number: $number) {
      id
      name
      number
      event {
        id
        title
      }
      judges {
        id
        judge {
          id
          firstName
          lastName
        }
        role
      }
    }
  }
`;

export const DELETE_MAT = gql`
  mutation DeleteMat($id: ID!) {
    deleteMat(id: $id) {
      id
    }
  }
`;

export const ASSIGN_JUDGE_TO_MAT = gql`
  mutation AssignJudgeToMat($matId: ID!, $judgeId: ID!, $role: String) {
    assignJudgeToMat(matId: $matId, judgeId: $judgeId, role: $role) {
      id
      mat {
        id
        name
      }
      judge {
        id
        firstName
        lastName
      }
      role
    }
  }
`;

export const REMOVE_JUDGE_FROM_MAT = gql`
  mutation RemoveJudgeFromMat($matId: ID!, $judgeId: ID!) {
    removeJudgeFromMat(matId: $matId, judgeId: $judgeId) {
      id
    }
  }
`;

// Мутации для сеток
export const GENERATE_BRACKETS_FOR_EVENT = gql`
  mutation GenerateBracketsForEvent($eventId: ID!) {
    generateBracketsForEvent(eventId: $eventId) {
      id
      bracketSize
      startTime
      weightCategory {
        id
        label
        ageGroup {
          name
        }
        discipline {
          displayName
        }
      }
    }
  }
`;

export const DELETE_BRACKET = gql`
  mutation DeleteBracket($id: ID!) {
    deleteBracket(id: $id) {
      id
    }
  }
`;

// Мутации для боев
export const START_FIGHT = gql`
  mutation StartFight($id: ID!) {
    startFight(id: $id) {
      id
      status
      actualStartTime
    }
  }
`;

export const UPDATE_FIGHT_SCORES = gql`
  mutation UpdateFightScores(
    $fightId: ID!
    $participant1Score: Int
    $participant2Score: Int
    $participant1Penalty: Int
    $participant2Penalty: Int
    $participant1Submission: Boolean
    $participant2Submission: Boolean
  ) {
    updateFightScores(
      fightId: $fightId
      participant1Score: $participant1Score
      participant2Score: $participant2Score
      participant1Penalty: $participant1Penalty
      participant2Penalty: $participant2Penalty
      participant1Submission: $participant1Submission
      participant2Submission: $participant2Submission
    ) {
      id
      participant1Score
      participant2Score
      participant1Penalty
      participant2Penalty
      participant1Submission
      participant2Submission
      judge {
        id
        firstName
        lastName
      }
    }
  }
`;

export const ADD_FIGHT_TIME = gql`
  mutation AddFightTime($fightId: ID!, $seconds: Int!) {
    addFightTime(fightId: $fightId, seconds: $seconds) {
      id
      totalPausedDuration
    }
  }
`;

export const START_OVERTIME = gql`
  mutation StartOvertime($fightId: ID!) {
    startOvertime(fightId: $fightId) {
      id
      overtimePlayed
    }
  }
`;

export const UPDATE_OVERTIME_SCORES = gql`
  mutation UpdateOvertimeScores(
    $fightId: ID!
    $overtimeParticipant1Score: Int
    $overtimeParticipant2Score: Int
  ) {
    updateOvertimeScores(
      fightId: $fightId
      overtimeParticipant1Score: $overtimeParticipant1Score
      overtimeParticipant2Score: $overtimeParticipant2Score
    ) {
      id
      overtimeParticipant1Score
      overtimeParticipant2Score
      judge {
        id
        firstName
        lastName
      }
    }
  }
`;

export const SUBMIT_JUDGE_DECISION = gql`
  mutation SubmitJudgeDecision($fightId: ID!, $winnerId: ID!, $reason: String!) {
    submitJudgeDecision(fightId: $fightId, winnerId: $winnerId, reason: $reason) {
      id
      judgeDecision
      judgeDecisionWinner {
        id
        firstName
        lastName
      }
      judgeDecisionReason
      winner {
        id
        firstName
        lastName
      }
    }
  }
`;

export const COMPLETE_FIGHT = gql`
  mutation CompleteFight($id: ID!) {
    completeFight(id: $id) {
      id
      status
      winner {
        id
        firstName
        lastName
      }
      actualEndTime
    }
  }
`;

export const PAUSE_FIGHT = gql`
  mutation PauseFight($id: ID!) {
    pauseFight(id: $id) {
      id
      status
      pausedAt
    }
  }
`;

export const RESUME_FIGHT = gql`
  mutation ResumeFight($id: ID!) {
    resumeFight(id: $id) {
      id
      status
      pausedAt
      totalPausedDuration
    }
  }
`;

