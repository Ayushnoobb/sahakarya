package chatfiles

import (
	"app/handlers/chats"
	"app/models"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/web"
)

func Show(r *web.Request) *web.Response {
	_, room, err := chats.MemberRoom(r)
	if err != nil {
		return web.Fail(err)
	}
	message, err := model.FromRoute[models.ChatMessage](r, "message")
	if err != nil {
		return web.Fail(err)
	}
	if message.ChatRoomID != room.ID || message.FilePath == nil || message.FileName == nil {
		return web.Abort(404)
	}
	response := web.DiskDownload(storage.From(r).Disk("local"), *message.FilePath, *message.FileName)
	response.Header.Set("Cache-Control", "private, no-store")
	return response
}
