import { gql } from "@apollo/client";

// Запросы для ковров
export const GET_MATS_BY_EVENT = gql`
  query MatsByEvent($eventId: ID!) {
    matsByEvent(eventId: $eventId) {
      id
      name
      number
      createdAt
      updatedAt
      judges {
        id
        judge {
          id
          firstName
          lastName
          middleName
        }
        role
      }
    }
  }
`;

export const GET_MY_MATS_BY_EVENT = gql`
  query MyMatsByEvent($eventId: ID!) {
    myMatsByEvent(eventId: $eventId) {
      id
      name
      number
      createdAt
      updatedAt
      judges {
        id
        judge {
          id
          firstName
          lastName
          middleName
        }
        role
      }
      fights {
        id
        round
        position
        isFinal
        status
        scheduledTime
        participant1 {
          id
          firstName
          lastName
          middleName
        }
        participant2 {
          id
          firstName
          lastName
          middleName
        }
        winner {
          id
          firstName
          lastName
        }
        bracket {
          id
          weightCategory {
            id
            label
            weight
            gender
            ageGroup {
              name
              minAge
              maxAge
            }
            discipline {
              name
              displayName
            }
          }
        }
      }
    }
  }
`;

export const GET_MAT = gql`
  query Mat($id: ID!) {
    mat(id: $id) {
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
          middleName
        }
        role
      }
      fights {
        id
        round
        position
        status
      }
    }
  }
`;

// Запросы для судей
export const GET_JUDGES = gql`
  query Judges {
    judges {
      id
      firstName
      lastName
      middleName
      phone
      email
      isActive
      createdAt
      updatedAt
    }
  }
`;

export const GET_JUDGE = gql`
  query Judge($id: ID!) {
    judge(id: $id) {
      id
      firstName
      lastName
      middleName
      phone
      email
      isActive
      events {
        id
        event {
          id
          title
        }
      }
      mats {
        id
        mat {
          id
          name
          number
        }
        role
      }
    }
  }
`;

export const GET_JUDGES_BY_EVENT = gql`
  query JudgesByEvent($eventId: ID!) {
    judgesByEvent(eventId: $eventId) {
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

// Запросы для сеток
export const GET_BRACKETS_BY_EVENT = gql`
  query BracketsByEvent($eventId: ID!) {
    bracketsByEvent(eventId: $eventId) {
      id
      bracketSize
      startTime
      createdAt
      weightCategory {
        id
        label
        weight
        gender
        ageGroup {
          name
          minAge
          maxAge
        }
        discipline {
          name
          displayName
        }
      }
      fights {
        id
        round
        position
        isFinal
        participant1 {
          id
          firstName
          lastName
          middleName
        }
        participant2 {
          id
          firstName
          lastName
          middleName
        }
        winner {
          id
          firstName
          lastName
        }
        isBye
        scheduledTime
        status
        mat {
          id
          name
          number
        }
      }
    }
  }
`;

export const GET_BRACKET = gql`
  query Bracket($id: ID!) {
    bracket(id: $id) {
      id
      bracketSize
      startTime
      createdAt
      event {
        id
        title
      }
      weightCategory {
        id
        label
        weight
        gender
        ageGroup {
          name
          minAge
          maxAge
        }
        discipline {
          name
          displayName
        }
      }
      fights {
        id
        round
        position
        isFinal
        participant1 {
          id
          firstName
          lastName
          middleName
        }
        participant2 {
          id
          firstName
          lastName
          middleName
        }
        winner {
          id
          firstName
          lastName
        }
        isBye
        scheduledTime
        status
      }
    }
  }
`;

// Запросы для боев
export const GET_FIGHTS_BY_BRACKET = gql`
  query FightsByBracket($bracketId: ID!) {
    fightsByBracket(bracketId: $bracketId) {
      id
      round
      position
      isFinal
      participant1 {
        id
        firstName
        lastName
        middleName
      }
      participant2 {
        id
        firstName
        lastName
        middleName
      }
      winner {
        id
        firstName
        lastName
      }
      isBye
      scheduledTime
      status
      mat {
        id
        name
      }
    }
  }
`;

export const GET_FIGHT = gql`
  query Fight($id: ID!) {
    fight(id: $id) {
      id
      round
      position
      isFinal
      participant1 {
        id
        firstName
        lastName
        middleName
        organization
      }
      participant2 {
        id
        firstName
        lastName
        middleName
        organization
      }
      winner {
        id
        firstName
        lastName
      }
      isBye
      scheduledTime
      actualStartTime
      actualEndTime
      status
      mat {
        id
        name
        judges {
          id
          judge {
            id
            firstName
            lastName
          }
        }
      }
      judge {
        id
        firstName
        lastName
      }
      bracket {
        id
        weightCategory {
          id
          label
          weight
          gender
          ageGroup {
            id
            name
            minAge
            maxAge
          }
          discipline {
            id
            name
            displayName
          }
        }
      }
      participant1Score
      participant2Score
      participant1Penalty
      participant2Penalty
      participant1Submission
      participant2Submission
      overtimePlayed
      pausedAt
      totalPausedDuration
    }
  }
`;

export const GET_FIGHTS_BY_MAT = gql`
  query FightsByMat($matId: ID!) {
    fightsByMat(matId: $matId) {
      id
      round
      position
      status
      scheduledTime
      participant1 {
        id
        firstName
        lastName
      }
      participant2 {
        id
        firstName
        lastName
      }
      bracket {
        id
        weightCategory {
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
  }
`;

export const GET_NEXT_FIGHT_BY_MAT = gql`
  query NextFightByMat($matId: ID!) {
    nextFightByMat(matId: $matId) {
      id
      round
      position
      participant1 {
        id
        firstName
        lastName
        middleName
      }
      participant2 {
        id
        firstName
        lastName
        middleName
      }
      bracket {
        id
        weightCategory {
          label
          ageGroup {
            name
          }
          discipline {
            displayName
          }
        }
      }
      judge {
        id
        firstName
        lastName
      }
    }
  }
`;

