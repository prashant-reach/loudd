/**
 * Re-export of the persistence layer for backwards compat with existing imports.
 */
export {
  bulkUpdateTopicStatus,
  deleteTopic,
  getTopic,
  listTopics,
  saveTopic,
  updateTopicDirection,
  updateTopicStatus,
  type ContentType,
  type StoredTopic,
  type TopicSource,
  type TopicStatus,
} from "./persistence/topics";
