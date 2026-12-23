package routes

import (
	"app/actions"
	"app/models"
	"go.laravel.com/routing"
	"go.laravel.com/web"
)

func Channels(channel *routing.Channels) {
	channel.Private("chat-rooms.{room}", func(r *web.Request) (bool, error) {
		user := models.CurrentUser(r)
		if user == nil {
			return false, nil
		}
		id, err := r.PathInt("room")
		if err != nil {
			return false, err
		}
		return actions.CanAccessChat(r, user.ID, int64(id))
	})
	channel.Private("chat-users.{user}", func(r *web.Request) (bool, error) {
		user := models.CurrentUser(r)
		if user == nil {
			return false, nil
		}
		id, err := r.PathInt("user")
		return err == nil && user.ID == int64(id), err
	})
}
